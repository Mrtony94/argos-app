-- =============================================================================
-- Etapa 0 · Cimientos — 0002 · Helpers de claims multi-box (ADR-0008)
-- Agente: db-backend.
--
-- Estas funciones leen el rol/box CACHEADO EN EL JWT por el hook de acceso de GoTrue
-- (ver 0005). No consultan `app.box_members` en cada peticion: el claim ya trae la lista.
--
-- FORMA EXACTA DEL CLAIM (contrato para app/web/security-privacy):
--   El JWT lleva un claim de primer nivel `box_roles`, un array JSON:
--     "box_roles": [
--       { "box_id": "<uuid>", "role": "owner|coach|staff|athlete",
--         "status": "active", "coach_ref_id": "<uuid|null>" },
--       ...
--     ]
--   El rol se evalua SIEMPRE por `box_id` de la fila, nunca como rol global.
--   `role` de Postgres sigue siendo `authenticated`; el rol de negocio va en `box_roles`.
--
-- Viven en `private` (no expuesto). Las usan las politicas RLS y las vistas/RPC de `api`,
-- que se ejecutan en contexto del propietario (definer); los roles de cliente NO necesitan
-- — ni tienen — acceso directo a `private`.
-- =============================================================================
\set ON_ERROR_STOP on

-- Lista de roles por box del usuario actual (claim `box_roles`).
create or replace function private.box_roles()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb -> 'box_roles',
    '[]'::jsonb
  )
$$;

-- ¿El usuario actual tiene alguno de `p_roles` (activo) en `p_box_id`?
create or replace function private.has_box_role(p_box_id uuid, p_roles text[])
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from jsonb_array_elements(private.box_roles()) e
    where (e->>'box_id')::uuid = p_box_id
      and (e->>'role') = any (p_roles)
      and coalesce(e->>'status', 'active') = 'active'
  )
$$;

-- ¿El usuario actual es miembro (cualquier rol activo) de `p_box_id`?
create or replace function private.is_box_member(p_box_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.has_box_role(p_box_id, array['owner','coach','staff','athlete'])
$$;

-- ¿El usuario actual es el coach que atiende a `p_user_id` en `p_box_id`?
-- (coach_ref_id del socio = uid del coach), leyendo del claim del propio coach no basta;
-- esta relacion se comprueba contra la tabla en las vistas de salud (ver 0006). Aqui
-- ofrecemos el helper de rol de coach en el box:
create or replace function private.is_box_coach(p_box_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.has_box_role(p_box_id, array['coach'])
$$;

create or replace function private.is_box_owner(p_box_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.has_box_role(p_box_id, array['owner'])
$$;

-- Estas funciones NO se conceden a anon/authenticated (no tienen USAGE sobre `private`).
revoke all on function private.box_roles(),
                      private.has_box_role(uuid, text[]),
                      private.is_box_member(uuid),
                      private.is_box_coach(uuid),
                      private.is_box_owner(uuid)
  from public;
