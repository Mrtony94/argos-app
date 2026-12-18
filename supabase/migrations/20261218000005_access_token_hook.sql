-- =============================================================================
-- Etapa 0 · Cimientos — 0005 · Hook de acceso de GoTrue (custom access token)
-- Agente: db-backend. ADR-0008 §multi-box.
--
-- GoTrue llama a esta funcion al emitir/refrescar el JWT y le inyecta el claim `box_roles`
-- con el rol por box del usuario, cacheado en el token (no se consulta box_members en cada
-- peticion de PostgREST).
--
-- FORMA DEL CLAIM (contrato, ver tambien 0002):
--   claims.box_roles = [
--     { "box_id": "<uuid>", "role": "owner|coach|staff|athlete",
--       "status": "active", "coach_ref_id": "<uuid|null>" }, ...
--   ]
--
-- CONFIGURACION EN GoTrue (peticion a devops, ver docs/requests/devops.md):
--   GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_ENABLED=true
--   GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_URI=pg-functions://postgres/private/custom_access_token_hook
-- =============================================================================
\set ON_ERROR_STOP on

create or replace function private.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid    uuid;
  v_claims jsonb;
  v_roles  jsonb;
begin
  v_uid    := (event->>'user_id')::uuid;
  v_claims := coalesce(event->'claims', '{}'::jsonb);

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'box_id',       bm.box_id,
             'role',         bm.role,
             'status',       bm.status,
             'coach_ref_id', bm.coach_ref_id
           )),
           '[]'::jsonb)
    into v_roles
  from app.box_members bm
  where bm.user_id = v_uid
    and bm.status  = 'active';

  v_claims := jsonb_set(v_claims, '{box_roles}', v_roles);
  event    := jsonb_set(event, '{claims}', v_claims);
  return event;
end $$;

-- Solo GoTrue (supabase_auth_admin) puede ejecutar el hook; nunca los roles de cliente.
revoke all on function private.custom_access_token_hook(jsonb)
  from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant usage on schema private to supabase_auth_admin;
    grant execute on function private.custom_access_token_hook(jsonb) to supabase_auth_admin;
    -- El hook necesita leer la membresia para construir el claim.
    grant select on app.box_members to supabase_auth_admin;
    grant usage on schema app to supabase_auth_admin;
  end if;
end $$;
