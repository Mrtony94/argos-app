-- =============================================================================
-- Etapa 0 · Cimientos — 0003 · Tablas nucleo multi-box + RLS + politicas
-- Agente: db-backend. Matriz: docs/security/permissions-matrix.md §3.
--
-- ALCANCE (cimientos): solo lo minimo que hace cumplir el modelo de seguridad:
--   app.profiles, app.boxes, app.box_members, app.consents, health.health_flags.
-- El esquema de producto (clases, reservas, WODs, resultados, metricas, billing,
-- competicion, comunidad) es ALCANCE DE ETAPA 1 (ver docs/requests/*.md).
--
-- Invariantes (tests 00/01/05):
--   - RLS activado en TODAS las tablas privadas.
--   - Ningun privilegio directo a anon/authenticated sobre tablas privadas.
--   - El acceso del cliente es SOLO por vistas/RPC de `api` (ver 0006).
-- Las politicas RLS son defensa en profundidad: se evaluan en contexto del propietario
-- de las vistas/RPC de `api`; aun asi filtran por box/usuario.
-- =============================================================================
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- app.profiles — perfil ligado a auth.users (1:1).
-- ---------------------------------------------------------------------------
create table if not exists app.profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  locale     text not null default 'es',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- app.boxes — el box (centro). Todo dato de box lleva box_id -> aqui.
-- ---------------------------------------------------------------------------
create table if not exists app.boxes (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  timezone   text not null default 'Europe/Madrid',
  locale     text not null default 'es',
  is_public  boolean not null default true,  -- ficha publica (web)
  settings   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- app.box_members — membresia y ROL por box. El rol NO lo edita el socio (test 05):
-- sin INSERT/UPDATE/DELETE de cliente; cambios por RPC que exige owner (ver 0006).
-- ---------------------------------------------------------------------------
create table if not exists app.box_members (
  id           uuid primary key default gen_random_uuid(),
  box_id       uuid not null references app.boxes(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null check (role in ('owner','coach','staff','athlete')),
  status       text not null default 'active' check (status in ('active','invited','suspended','left')),
  coach_ref_id uuid references auth.users(id) on delete set null, -- coach que atiende al socio
  joined_at    timestamptz not null default now(),
  unique (box_id, user_id)
);
create index if not exists box_members_user_idx  on app.box_members(user_id);
create index if not exists box_members_box_idx    on app.box_members(box_id);
create index if not exists box_members_coach_idx  on app.box_members(coach_ref_id);

-- ---------------------------------------------------------------------------
-- app.consents — consentimientos del socio (gobiernan el acceso de salud).
-- El socio los gestiona por RPC; el owner ve que consintio, no el contenido.
-- ---------------------------------------------------------------------------
create table if not exists app.consents (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  box_id     uuid not null references app.boxes(id) on delete cascade,
  type       text not null check (type in ('health_coach','data_processing','marketing')),
  version    text not null,
  granted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, box_id, type)
);
create index if not exists consents_user_box_idx on app.consents(user_id, box_id);

-- Consentimiento vigente (helper usado por la vista de salud del coach y el cron).
create or replace function private.has_active_consent(p_user_id uuid, p_box_id uuid, p_type text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from app.consents c
    where c.user_id = p_user_id
      and c.box_id  = p_box_id
      and c.type    = p_type
      and c.granted_at is not null
      and c.revoked_at is null
  )
$$;
revoke all on function private.has_active_consent(uuid, uuid, text) from public;

-- ---------------------------------------------------------------------------
-- health.health_flags — salud (maxima sensibilidad). Texto libre CIFRADO (bytea).
-- Las columnas de texto libre (avoid/allowed/notes) se guardan cifradas con pgsodium
-- (ver 0004) como *_enc bytea. `zone`/`severity`/`has_restrictions` son estructurados
-- y los puede ver el coach por la vista (sin texto libre). Ver test 04.
-- ---------------------------------------------------------------------------
create table if not exists health.health_flags (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  box_id           uuid not null references app.boxes(id) on delete cascade,
  zone             text,                 -- zona afectada (estructurado)
  severity         text check (severity in ('info','caution','restriction')),
  has_restrictions boolean not null default false,
  avoid_enc        bytea,                -- texto libre CIFRADO (no se expone al coach)
  allowed_enc      bytea,                -- texto libre CIFRADO
  notes_enc        bytea,                -- notas clinicas CIFRADAS
  review_at        date,
  consent_id       uuid references app.consents(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, box_id, zone)
);
create index if not exists health_flags_user_box_idx on health.health_flags(user_id, box_id);

-- =============================================================================
-- RLS: activar en todas las tablas y revocar todo privilegio de cliente.
-- =============================================================================
alter table app.profiles        enable row level security;
alter table app.boxes           enable row level security;
alter table app.box_members     enable row level security;
alter table app.consents        enable row level security;
alter table health.health_flags enable row level security;

-- Forzar RLS tambien para el propietario de la tabla (defensa en profundidad).
alter table app.profiles        force row level security;
alter table app.boxes           force row level security;
alter table app.box_members     force row level security;
alter table app.consents        force row level security;
alter table health.health_flags force row level security;

-- Sin privilegios directos para roles de cliente (tests 01/03/04/05).
revoke all on app.profiles, app.boxes, app.box_members, app.consents
  from public, anon, authenticated;
revoke all on health.health_flags
  from public, anon, authenticated;

-- service_role (servidor) si puede operar directamente sobre lo privado.
grant select, insert, update, delete
  on app.profiles, app.boxes, app.box_members, app.consents, health.health_flags
  to service_role;

-- ---------------------------------------------------------------------------
-- Politicas RLS (defensa en profundidad). Nota: service_role omite RLS (BYPASSRLS
-- del rol en supabase/postgres). Estas politicas protegen cualquier acceso que no
-- sea superusuario, evaluando el claim box_roles por box.
-- ---------------------------------------------------------------------------

-- profiles: cada quien ve/edita su perfil.
drop policy if exists profiles_self_select on app.profiles;
create policy profiles_self_select on app.profiles
  for select using (user_id = auth.uid());
drop policy if exists profiles_self_upsert on app.profiles;
create policy profiles_self_upsert on app.profiles
  for insert with check (user_id = auth.uid());
drop policy if exists profiles_self_update on app.profiles;
create policy profiles_self_update on app.profiles
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- boxes: ficha publica visible; miembros ven su box; owner puede actualizar.
drop policy if exists boxes_public_select on app.boxes;
create policy boxes_public_select on app.boxes
  for select using (is_public or private.is_box_member(id));
drop policy if exists boxes_owner_update on app.boxes;
create policy boxes_owner_update on app.boxes
  for update using (private.is_box_owner(id)) with check (private.is_box_owner(id));

-- box_members: el socio ve su propia membresia y la de su box; sin escritura de cliente.
drop policy if exists box_members_select on app.box_members;
create policy box_members_select on app.box_members
  for select using (
    user_id = auth.uid()
    or private.is_box_member(box_id)
  );
-- Sin politicas de INSERT/UPDATE/DELETE: solo service_role (via RPC) escribe (test 05).

-- consents: propiedad del socio (ve/escribe lo suyo); el owner los ve por vista api aparte.
drop policy if exists consents_self_all on app.consents;
create policy consents_self_all on app.consents
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- health_flags: SOLO el propio socio (nunca el coach por la tabla; el coach usa la vista).
drop policy if exists health_flags_self_all on health.health_flags;
create policy health_flags_self_all on health.health_flags
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
