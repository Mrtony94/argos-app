-- =============================================================================
-- Etapa 0 · Cimientos — 0006 · Superficie `api` minima (vistas + RPC)
-- Agente: db-backend. ADR-0002/0008, matriz §2/§3. Tests 02/03/04.
--
-- `api` es el UNICO esquema expuesto por PostgREST (PGRST_DB_SCHEMAS=api). Las vistas son
-- la unica via de lectura; las RPC `security definer` (search_path fijado, execute revocado
-- a public y concedido solo a los roles previstos) la unica via de escritura.
--
-- Nota de modelo: por ADR-0002 los roles de cliente NO tienen acceso directo ni USAGE sobre
-- los esquemas privados (lo exigen los tests 01/02/05). Por eso las vistas de `api` se
-- exponen como SECURITY DEFINER (security_invoker por defecto = off) y filtran por box/usuario
-- en su propio WHERE con auth.uid()/claims; no pueden ser security_invoker porque eso exigiria
-- conceder SELECT sobre las tablas privadas. Las tablas conservan RLS (defensa en profundidad).
--
-- IMPORTANTE (regla de PostgreSQL): el usuario de una vista debe poder EJECUTAR todas las
-- funciones referenciadas en el CUERPO de la vista, aunque la vista sea definer para el acceso
-- a tablas. Por tanto, estas vistas NO pueden llamar a helpers de `private` (eso obligaria a
-- dar USAGE sobre `private` a `authenticated`, prohibido por el test 02 / amenaza T-06): la
-- logica del claim `box_roles` se INLINEA con funciones de pg_catalog (current_setting + jsonb).
-- Los helpers private.* siguen usandose en las politicas RLS y en las RPC security definer, que
-- se evaluan en contexto del propietario, donde si son ejecutables.
-- ALCANCE: solo vistas/RPC sobre el nucleo. Los RPC de producto (book_class, submit_result,
-- publish_workout, etc.) y sus vistas (my_results, ...) son ETAPA 1 (ver docs/requests/*).
-- =============================================================================
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- VISTAS DE LECTURA
-- ---------------------------------------------------------------------------

-- Mis membresias (box + rol). Unica via de lectura de box_members para el cliente.
create or replace view api.my_boxes as
  select
    bm.box_id,
    b.slug,
    b.name,
    bm.role,
    bm.status,
    bm.coach_ref_id,
    bm.joined_at
  from app.box_members bm
  join app.boxes b on b.id = bm.box_id
  where bm.user_id = auth.uid();

-- Mi perfil.
create or replace view api.my_profile as
  select user_id, display_name, locale, created_at, updated_at
  from app.profiles
  where user_id = auth.uid();

-- Mis consentimientos.
create or replace view api.my_consents as
  select id, box_id, type, version, granted_at, revoked_at, created_at
  from app.consents
  where user_id = auth.uid();

-- El owner ve QUE consintio cada socio de su box (tipo/version/fechas), NO el contenido.
--
-- Nota de permisos (PostgreSQL): el USUARIO de una vista debe poder EJECUTAR todas las
-- funciones usadas en el CUERPO de la vista, aunque la vista sea definer (owner) para el
-- acceso a tablas. Por eso NO llamamos aqui a private.is_box_owner (exigiria conceder a
-- `authenticated` USAGE sobre el esquema `private` + EXECUTE, violando la invariante T-06 /
-- test security/02). En su lugar inlineamos el chequeo del claim `box_roles` (solo
-- current_setting + funciones jsonb de pg_catalog, ejecutables por cualquier rol). La lectura
-- de app.consents corre en contexto del propietario de la vista (defensa en profundidad RLS
-- intacta; el cliente nunca accede a la tabla directamente).
create or replace view api.box_consents as
  select c.id, c.box_id, c.user_id, c.type, c.version, c.granted_at, c.revoked_at
  from app.consents c
  where exists (
    select 1
    from jsonb_array_elements(
      coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb -> 'box_roles', '[]'::jsonb)
    ) e
    where (e->>'box_id')::uuid = c.box_id
      and (e->>'role') = 'owner'
      and coalesce(e->>'status', 'active') = 'active'
  );

-- Vista de salud del coach: zona + restricciones estructuradas, SIN texto libre (test 04).
-- Solo filas de socios que el coach atiende (coach_ref_id) en su box y con consentimiento
-- de salud vigente. El acceso cae en cuanto se revoca el consentimiento o cambia el coach.
--
-- Nota de permisos (igual que api.box_consents): no llamamos a private.is_box_coach ni a
-- private.has_active_consent desde el cuerpo de la vista, porque el usuario de la vista
-- tendria que poder ejecutarlas (y eso exigiria USAGE sobre `private` para `authenticated`,
-- rompiendo la invariante T-06 / test security/02). Inlineamos: (1) el claim de coach del box
-- con funciones de pg_catalog, (2) la relacion coach->socio y (3) el consentimiento vigente
-- como EXISTS sobre tablas, leidas en contexto del propietario de la vista (RLS intacta como
-- defensa en profundidad; el cliente nunca toca las tablas).
create or replace view api.health_coach_view as
  select
    hf.user_id,
    hf.box_id,
    hf.zone,
    hf.severity,
    hf.has_restrictions,
    hf.review_at
  from health.health_flags hf
  where
    -- (1) el solicitante es coach activo del box (claim box_roles del JWT)
    exists (
      select 1
      from jsonb_array_elements(
        coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb -> 'box_roles', '[]'::jsonb)
      ) e
      where (e->>'box_id')::uuid = hf.box_id
        and (e->>'role') = 'coach'
        and coalesce(e->>'status', 'active') = 'active'
    )
    -- (2) y es el coach que atiende a ese socio
    and exists (
      select 1 from app.box_members am
      where am.box_id = hf.box_id
        and am.user_id = hf.user_id
        and am.coach_ref_id = auth.uid()
        and am.status = 'active'
    )
    -- (3) y hay consentimiento de salud vigente
    and exists (
      select 1 from app.consents c
      where c.user_id = hf.user_id
        and c.box_id  = hf.box_id
        and c.type    = 'health_coach'
        and c.granted_at is not null
        and c.revoked_at is null
    );

-- Concesion de lectura: solo por estas vistas (api). anon no ve nada privado.
grant select on api.my_boxes, api.my_profile, api.my_consents,
                api.box_consents, api.health_coach_view
  to authenticated;

-- ---------------------------------------------------------------------------
-- RPC DE ESCRITURA (security definer)
-- ---------------------------------------------------------------------------

-- Otorgar/actualizar un consentimiento del propio socio.
create or replace function api.grant_consent(p_box_id uuid, p_type text, p_version text)
returns app.consents
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row app.consents;
begin
  if v_uid is null then
    raise exception 'auth required' using errcode = '28000';
  end if;
  insert into app.consents (user_id, box_id, type, version, granted_at, revoked_at)
  values (v_uid, p_box_id, p_type, p_version, now(), null)
  on conflict (user_id, box_id, type)
  do update set version = excluded.version, granted_at = now(), revoked_at = null
  returning * into v_row;
  return v_row;
end $$;

-- Revocar un consentimiento del propio socio (dispara el borrado de salud en <24h, cron).
create or replace function api.revoke_consent(p_box_id uuid, p_type text)
returns app.consents
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row app.consents;
begin
  if v_uid is null then
    raise exception 'auth required' using errcode = '28000';
  end if;
  update app.consents
     set revoked_at = now()
   where user_id = v_uid and box_id = p_box_id and type = p_type
  returning * into v_row;
  if not found then
    raise exception 'consent not found' using errcode = 'P0002';
  end if;
  return v_row;
end $$;

-- Alta/edicion de un flag de salud del propio socio (cifra el texto libre).
create or replace function api.upsert_health_flag(
  p_box_id   uuid,
  p_zone     text,
  p_severity text,
  p_avoid    text default null,
  p_allowed  text default null,
  p_notes    text default null,
  p_review_at date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'auth required' using errcode = '28000';
  end if;
  insert into health.health_flags (
    user_id, box_id, zone, severity, has_restrictions,
    avoid_enc, allowed_enc, notes_enc, review_at
  )
  values (
    v_uid, p_box_id, p_zone, p_severity,
    (p_avoid is not null or p_allowed is not null),
    private.health_encrypt(p_avoid),
    private.health_encrypt(p_allowed),
    private.health_encrypt(p_notes),
    p_review_at
  )
  on conflict (user_id, box_id, zone)
  do update set
    severity        = excluded.severity,
    has_restrictions= excluded.has_restrictions,
    avoid_enc       = excluded.avoid_enc,
    allowed_enc     = excluded.allowed_enc,
    notes_enc       = excluded.notes_enc,
    review_at       = excluded.review_at,
    updated_at      = now()
  returning id into v_id;
  return v_id;
end $$;

-- Cambio de rol/alta de miembro: SOLO el owner del box (test 05: sin escalada de rol).
create or replace function api.set_member_role(p_box_id uuid, p_user_id uuid, p_role text)
returns app.box_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row app.box_members;
begin
  if not private.is_box_owner(p_box_id) then
    raise exception 'only the box owner can change roles' using errcode = '42501';
  end if;
  if p_role not in ('owner','coach','staff','athlete') then
    raise exception 'invalid role %', p_role using errcode = '22023';
  end if;
  insert into app.box_members (box_id, user_id, role, status)
  values (p_box_id, p_user_id, p_role, 'active')
  on conflict (box_id, user_id)
  do update set role = excluded.role
  returning * into v_row;
  return v_row;
end $$;

-- execute: revocar a public, conceder solo a authenticated.
revoke all on function
  api.grant_consent(uuid, text, text),
  api.revoke_consent(uuid, text),
  api.upsert_health_flag(uuid, text, text, text, text, text, date),
  api.set_member_role(uuid, uuid, text)
  from public;

grant execute on function
  api.grant_consent(uuid, text, text),
  api.revoke_consent(uuid, text),
  api.upsert_health_flag(uuid, text, text, text, text, text, date),
  api.set_member_role(uuid, uuid, text)
  to authenticated;
