-- =============================================================================
-- Etapa 0 · Cimientos — 0007 · Privacidad por cron (borrado y retencion)
-- Agente: db-backend. Matriz §3.2 (reglas duras de health).
--
-- ALCANCE: SOLO los jobs de privacidad que exige la Etapa 0:
--   (a) revocar consentimiento de salud -> borrar health.* del socio en ese box en <24h.
--   (b) esqueleto de retencion clinica (5 anos, parametrizable por CCAA).
-- Los jobs de PRODUCTO (waitlist, cola de notificaciones, agregados, liga) son ETAPA 1.
--
-- pg_cron solo existe en produccion (supabase/postgres con shared_preload_libraries). En la
-- base pelada de la CI no esta: la programacion va tras una guarda y se omite sin fallar.
-- =============================================================================
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- Config parametrizable (retencion clinica por CCAA, etc.).
-- ---------------------------------------------------------------------------
create table if not exists private.app_config (
  key   text primary key,
  value jsonb not null
);
alter table private.app_config enable row level security;
alter table private.app_config force row level security;
revoke all on private.app_config from public, anon, authenticated;

insert into private.app_config(key, value)
values ('clinical_retention_years', '5'::jsonb)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- (a) Borrado de salud al revocar el consentimiento (< 24h).
--     Borra las filas de salud del socio en los boxes donde consintio y ya revoco.
-- ---------------------------------------------------------------------------
create or replace function private.purge_revoked_health()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from health.health_flags hf
  where exists (
    select 1 from app.consents c
    where c.user_id = hf.user_id
      and c.box_id  = hf.box_id
      and c.type    = 'health_coach'
      and c.revoked_at is not null
  )
  and not private.has_active_consent(hf.user_id, hf.box_id, 'health_coach');
  get diagnostics v_deleted = row_count;
  return v_deleted;
end $$;
revoke all on function private.purge_revoked_health() from public;

-- ---------------------------------------------------------------------------
-- (b) Retencion clinica: borrar salud mas antigua que N anos (parametrizable).
--     Esqueleto: aqui usa created_at; en Etapa 1 se afinara al "alta del proceso".
-- ---------------------------------------------------------------------------
create or replace function private.purge_expired_clinical()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_years   int;
  v_deleted integer;
begin
  select coalesce((value::text)::int, 5) into v_years
    from private.app_config where key = 'clinical_retention_years';
  v_years := coalesce(v_years, 5);

  delete from health.health_flags
  where created_at < now() - make_interval(years => v_years);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end $$;
revoke all on function private.purge_expired_clinical() from public;

-- ---------------------------------------------------------------------------
-- Programacion (solo si pg_cron esta disponible).
-- ---------------------------------------------------------------------------
-- IDEMPOTENCIA REAL (ver docs/requests/db-backend.md §A, primer despliegue real):
--   * `perform cron.unschedule('x') where exists(...)` NO es seguro: en un SELECT/PERFORM sin
--     FROM, Postgres evalua la funcion de la lista de seleccion aunque el WHERE sea falso, asi
--     que des-programa un job inexistente y aborta con "could not find valid entry for job" en
--     una BD limpia. Por eso solo des-programamos tras comprobar su existencia en cron.job.
--   * En el pg_cron de supabase/postgres 15.8, `cron.schedule` NO deduplica por jobname (crea
--     duplicados). Por eso des-programamos por jobid TODAS las entradas previas de ESTOS dos
--     jobnames antes de volver a crearlos (sin tocar otros jobs). Resultado: tras la migracion
--     queda EXACTAMENTE la lista de abajo, y es re-ejecutable sin error ni duplicados.
do $$
declare
  r record;
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    -- Limpieza: des-programa por jobid cualquier entrada previa de estos jobs (evita duplicados).
    for r in
      select jobid from cron.job
      where jobname in ('argos_purge_revoked_health', 'argos_purge_expired_clinical')
    loop
      perform cron.unschedule(r.jobid);
    end loop;

    -- borrado por revocacion: cada hora (garantiza < 24h holgadamente).
    perform cron.schedule('argos_purge_revoked_health', '0 * * * *',
      $cmd$ select private.purge_revoked_health(); $cmd$);

    -- retencion clinica: diario 03:30.
    perform cron.schedule('argos_purge_expired_clinical', '30 3 * * *',
      $cmd$ select private.purge_expired_clinical(); $cmd$);
  else
    raise notice 'pg_cron no disponible; jobs de privacidad no programados en esta base (OK en CI).';
  end if;
end $$;
