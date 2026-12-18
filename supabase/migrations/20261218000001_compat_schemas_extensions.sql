-- =============================================================================
-- Etapa 0 · Cimientos — 0001 · Roles, esquemas, extensiones y compatibilidad
-- Agente: db-backend. Refs: ADR-0002, ADR-0008, docs/architecture/overview.md,
-- docs/security/permissions-matrix.md, docs/requests/db-backend.md.
--
-- Objetivo de este fichero:
--   1. Garantizar los ROLES que espera el stack de Supabase (anon, authenticated,
--      authenticator, supabase_auth_admin, supabase_storage_admin, supabase_admin,
--      service_role).
--   2. Garantizar el esquema `auth` y los helpers `auth.uid()/auth.jwt()/auth.role()`
--      cuando no existan (p. ej. en la base `postgres:15` de la CI). En la base real
--      `supabase/postgres` ya vienen; aqui NUNCA se sobrescriben (guardas IF NOT EXISTS).
--   3. Crear los esquemas privados (app, health, billing, community, private) y el
--      esquema expuesto `api`, revocando todo acceso de cliente a lo privado.
--   4. Activar las extensiones (postgis, pg_cron, pgsodium, supabase_vault) SOLO si
--      estan disponibles, para que la migracion aplique tambien en una base pelada.
--
-- Portabilidad: la CI (`db-tests`) aplica estas migraciones sobre `postgres:15`, que no
-- trae las extensiones de Supabase ni el esquema `auth`. Todo lo especifico de Supabase
-- va detras de guardas para no romper esa base; en produccion (supabase/postgres) todo
-- esta presente y las guardas son no-ops.
-- =============================================================================
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- 1. Roles del stack. Idempotente (no falla si ya existen en supabase/postgres).
-- ---------------------------------------------------------------------------
do $$
declare
  r text;
  login_roles text[] := array['authenticator','supabase_auth_admin','supabase_storage_admin','supabase_admin'];
  nologin_roles text[] := array['anon','authenticated','service_role'];
begin
  foreach r in array nologin_roles loop
    if not exists (select 1 from pg_roles where rolname = r) then
      execute format('create role %I nologin noinherit', r);
    end if;
  end loop;
  foreach r in array login_roles loop
    if not exists (select 1 from pg_roles where rolname = r) then
      execute format('create role %I login noinherit', r);
    end if;
  end loop;

  -- `authenticator` puede asumir los roles de cliente (modelo PostgREST).
  if exists (select 1 from pg_roles where rolname='authenticator') then
    execute 'grant anon, authenticated, service_role to authenticator';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Esquema `auth` y helpers de JWT (solo si faltan — nunca se sobrescriben).
--    En supabase/postgres estos los gestiona GoTrue; aqui solo cubrimos la base
--    pelada de la CI para que las politicas RLS que usan auth.uid()/auth.jwt()
--    puedan crearse (Postgres resuelve las funciones al crear la politica).
-- ---------------------------------------------------------------------------
create schema if not exists auth;

do $$
begin
  if to_regclass('auth.users') is null then
    create table auth.users (
      id uuid primary key default gen_random_uuid(),
      email text,
      created_at timestamptz not null default now()
    );
  end if;
end $$;

do $$
begin
  if to_regprocedure('auth.uid()') is null then
    execute $f$
      create function auth.uid() returns uuid
      language sql stable as $b$
        select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
      $b$;
    $f$;
  end if;

  if to_regprocedure('auth.jwt()') is null then
    execute $f$
      create function auth.jwt() returns jsonb
      language sql stable as $b$
        select coalesce(current_setting('request.jwt.claims', true)::jsonb, '{}'::jsonb)
      $b$;
    $f$;
  end if;

  if to_regprocedure('auth.role()') is null then
    execute $f$
      create function auth.role() returns text
      language sql stable as $b$
        select coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', 'anon')
      $b$;
    $f$;
  end if;
end $$;

-- anon/authenticated necesitan poder llamar a los helpers de auth (patron Supabase).
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant execute on function auth.jwt() to anon, authenticated, service_role;
grant execute on function auth.role() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Esquemas privados + esquema expuesto `api`.
-- ---------------------------------------------------------------------------
create schema if not exists app;
create schema if not exists health;
create schema if not exists billing;
create schema if not exists community;
create schema if not exists private;
create schema if not exists api;

-- Los esquemas privados NO son accesibles por los roles de cliente (ADR-0002).
-- Revocamos cualquier USAGE/CREATE heredado y no concedemos ninguno (test 02).
revoke all on schema app, health, billing, community, private from public, anon, authenticated;

-- El unico esquema expuesto por PostgREST (PGRST_DB_SCHEMAS=api) es `api`.
grant usage on schema api to anon, authenticated, service_role;

-- service_role (Edge Functions / cron) opera en servidor y puede recorrer lo privado.
grant usage on schema app, health, billing, community, private to service_role;

-- ---------------------------------------------------------------------------
-- 4. Extensiones — solo si estan disponibles (guardas para la base pelada de CI).
--    En produccion (supabase/postgres) todas existen.
--    pg_graphql se deja DESACTIVADO a proposito (menor superficie; lo exige el test 02).
-- ---------------------------------------------------------------------------
do $$
declare
  ext text;
  wanted text[] := array['postgis','pg_cron','pgsodium','supabase_vault'];
begin
  foreach ext in array wanted loop
    if exists (select 1 from pg_available_extensions where name = ext) then
      begin
        execute format('create extension if not exists %I', ext);
      exception when others then
        raise notice 'Extension % disponible pero no se pudo crear aqui (%). Se omite.', ext, sqlerrm;
      end;
    else
      raise notice 'Extension % no disponible en esta base; se omite (OK en CI pelada).', ext;
    end if;
  end loop;
end $$;
