-- =============================================================================
-- Etapa 0 · Cimientos — 0004 · Cifrado de salud (pgsodium) + auditoria append-only
-- Agente: db-backend. Matriz §3.2 y §3.5. Tests 04 y 07.
--
-- Cifrado: el texto libre de salud se guarda en columnas *_enc bytea (ver 0003). Aqui
-- definimos los helpers de cifrado/descifrado con pgsodium (AEAD determinista con clave
-- gestionada por pgsodium). En la base pelada de la CI (sin pgsodium) los helpers se crean
-- igual (el cuerpo plpgsql no se valida al crear) pero no se ejecutan; en produccion
-- (supabase/postgres) estan operativos. La clave se crea una sola vez si pgsodium existe.
--
-- Auditoria: private.audit_log es APPEND-ONLY (sin UPDATE/DELETE para nadie). Se rellena
-- por un trigger generico aplicado a health.* (y a billing.* en Etapa 1).
-- =============================================================================
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- Registro de claves de cifrado (referencia a la clave de pgsodium, nunca la clave).
-- ---------------------------------------------------------------------------
create table if not exists private.crypto_keys (
  name       text primary key,
  key_id     uuid not null,
  created_at timestamptz not null default now()
);
alter table private.crypto_keys enable row level security;
alter table private.crypto_keys force row level security;
revoke all on private.crypto_keys from public, anon, authenticated;

-- Crear la clave de salud una sola vez, solo si pgsodium esta disponible.
do $$
declare
  kid uuid;
begin
  if exists (select 1 from pg_extension where extname = 'pgsodium') then
    if not exists (select 1 from private.crypto_keys where name = 'health') then
      begin
        execute $q$ select id from pgsodium.create_key(name := 'argos_health') $q$ into kid;
        insert into private.crypto_keys(name, key_id) values ('health', kid);
      exception when others then
        raise notice 'pgsodium presente pero no se pudo crear la clave de salud (%). Se reintentara.', sqlerrm;
      end;
    end if;
  else
    raise notice 'pgsodium no disponible; cifrado de salud inactivo en esta base (OK en CI).';
  end if;
end $$;

-- Cifrar texto libre de salud -> bytea. Devuelve NULL si el texto es NULL.
create or replace function private.health_encrypt(p_plain text)
returns bytea
language plpgsql
stable
set search_path = ''
as $$
declare
  kid uuid;
begin
  if p_plain is null then
    return null;
  end if;
  select key_id into kid from private.crypto_keys where name = 'health';
  if kid is null then
    raise exception 'cifrado de salud no inicializado (falta clave pgsodium)';
  end if;
  return pgsodium.crypto_aead_det_encrypt(
    convert_to(p_plain, 'utf8'),
    convert_to('argos.health', 'utf8'),
    kid
  );
end $$;
revoke all on function private.health_encrypt(text) from public;

-- Descifrar (solo para el propio socio via RPC; nunca en la vista del coach).
create or replace function private.health_decrypt(p_cipher bytea)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  kid uuid;
begin
  if p_cipher is null then
    return null;
  end if;
  select key_id into kid from private.crypto_keys where name = 'health';
  if kid is null then
    raise exception 'cifrado de salud no inicializado (falta clave pgsodium)';
  end if;
  return convert_from(
    pgsodium.crypto_aead_det_decrypt(
      p_cipher,
      convert_to('argos.health', 'utf8'),
      kid
    ),
    'utf8'
  );
end $$;
revoke all on function private.health_decrypt(bytea) from public;

-- ---------------------------------------------------------------------------
-- private.audit_log — APPEND-ONLY. Toda lectura/escritura de salud y pagos deja rastro.
-- ---------------------------------------------------------------------------
create table if not exists private.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,            -- auth.uid() del que provoco el cambio (o NULL si cron)
  action      text not null,   -- INSERT | UPDATE | DELETE
  schema_name text not null,
  table_name  text not null,
  row_id      text,            -- clave de la fila afectada (texto para ser generico)
  box_id      uuid,            -- si la fila lleva box_id (para la vista de auditoria del box)
  at          timestamptz not null default now()
);
create index if not exists audit_log_box_idx on private.audit_log(box_id, at desc);

alter table private.audit_log enable row level security;
alter table private.audit_log force row level security;

-- Append-only y sin lectura de cliente (test 07): revocar TODO a todos los roles.
-- El trigger (security definer, propietario superusuario) inserta saltando estas restricciones.
revoke all on private.audit_log from public, anon, authenticated, service_role;
revoke update, delete, truncate on private.audit_log from public, anon, authenticated, service_role;
-- Sin politica permisiva: con RLS activado y sin policy, nadie (salvo bypassrls) lee/escribe.

-- Trigger generico de auditoria. security definer: inserta como propietario.
create or replace function private.audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row_id text;
  v_box_id uuid;
  v_rec    jsonb;
begin
  if tg_op = 'DELETE' then
    v_rec := to_jsonb(old);
  else
    v_rec := to_jsonb(new);
  end if;

  v_row_id := coalesce(v_rec->>'id', '');
  begin
    v_box_id := (v_rec->>'box_id')::uuid;
  exception when others then
    v_box_id := null;
  end;

  insert into private.audit_log(actor_id, action, schema_name, table_name, row_id, box_id)
  values (auth.uid(), tg_op, tg_table_schema, tg_table_name, v_row_id, v_box_id);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end $$;
revoke all on function private.audit_trigger() from public;

-- Aplicar auditoria a health.health_flags (billing.* se adjunta en Etapa 1).
drop trigger if exists audit_health_flags on health.health_flags;
create trigger audit_health_flags
  after insert or update or delete on health.health_flags
  for each row execute function private.audit_trigger();
