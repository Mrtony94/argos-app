-- =============================================================================
-- Datos · Aislamiento multi-box + salud con consentimiento (pgTAP, por rol)
-- Agente: db-backend. Complementa los tests estructurales de security-privacy
-- (03 aislamiento, 04 salud) con la PRUEBA A NIVEL DE DATOS que esos ficheros dejan
-- explicitamente a db-backend ("la prueba de datos A/B la activa db-backend").
--
-- Impersona por el claim del JWT (hook de acceso, ADR-0008): fija request.jwt.claims con
-- `sub` + `box_roles` y `set role authenticated`, y comprueba la superficie `api`.
--
-- Tolerante: se omite hasta que exista la superficie api.my_boxes + api.health_coach_view.
-- Requiere una base con pgTAP (en CI, cuando devops active un runner con pgTAP; ver
-- docs/requests/devops.md). pgsodium NO es necesario: las columnas *_enc se dejan NULL.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (
  to_regclass('api.my_boxes') IS NOT NULL
  AND to_regclass('api.health_coach_view') IS NOT NULL
) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(7);

-- --- Datos de prueba (como superusuario, antes de impersonar) -----------------
INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'ownerA@t'),
  ('a0000000-0000-0000-0000-000000000002', 'coachA@t'),
  ('a0000000-0000-0000-0000-000000000003', 'athA@t'),
  ('b0000000-0000-0000-0000-000000000004', 'athB@t')
ON CONFLICT (id) DO NOTHING;

INSERT INTO app.boxes (id, slug, name) VALUES
  ('a1111111-1111-1111-1111-111111111111', 'iso-a', 'ISO A'),
  ('b1111111-1111-1111-1111-111111111111', 'iso-b', 'ISO B')
ON CONFLICT (id) DO NOTHING;

INSERT INTO app.box_members (box_id, user_id, role, status, coach_ref_id) VALUES
  ('a1111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-000000000002', 'coach',   'active', NULL),
  ('a1111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-000000000003', 'athlete', 'active', 'a0000000-0000-0000-0000-000000000002'),
  ('b1111111-1111-1111-1111-111111111111', 'b0000000-0000-0000-0000-000000000004', 'athlete', 'active', NULL);

INSERT INTO app.consents (user_id, box_id, type, version, granted_at) VALUES
  ('a0000000-0000-0000-0000-000000000003', 'a1111111-1111-1111-1111-111111111111', 'health_coach', 'v1', now());

INSERT INTO health.health_flags (user_id, box_id, zone, severity, has_restrictions) VALUES
  ('a0000000-0000-0000-0000-000000000003', 'a1111111-1111-1111-1111-111111111111', 'hombro', 'restriction', true);

-- --- Impersonar al ATLETA A ---------------------------------------------------
SELECT set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000003","role":"authenticated","box_roles":[{"box_id":"a1111111-1111-1111-1111-111111111111","role":"athlete","status":"active"}]}',
  true);
SET LOCAL ROLE authenticated;

SELECT is((SELECT count(*)::int FROM api.my_boxes), 1,
          'atleta A ve exactamente su box (A)');
SELECT is((SELECT box_id FROM api.my_boxes), 'a1111111-1111-1111-1111-111111111111'::uuid,
          'atleta A ve el box A y no el B (aislamiento)');

RESET ROLE;

-- --- Impersonar al COACH A: ve la salud del atleta que atiende, con consentimiento ---
SELECT set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000002","role":"authenticated","box_roles":[{"box_id":"a1111111-1111-1111-1111-111111111111","role":"coach","status":"active"}]}',
  true);
SET LOCAL ROLE authenticated;

SELECT is((SELECT count(*)::int FROM api.health_coach_view), 1,
          'coach A ve 1 fila de salud (su atleta, con consentimiento)');
SELECT is((SELECT zone FROM api.health_coach_view), 'hombro',
          'coach A ve zona/restriccion estructurada (sin texto libre)');

RESET ROLE;

-- --- Impersonar al ATLETA B: no es coach, no ve salud; ni ve el box A ----------
SELECT set_config('request.jwt.claims',
  '{"sub":"b0000000-0000-0000-0000-000000000004","role":"authenticated","box_roles":[{"box_id":"b1111111-1111-1111-1111-111111111111","role":"athlete","status":"active"}]}',
  true);
SET LOCAL ROLE authenticated;

SELECT is((SELECT count(*)::int FROM api.health_coach_view), 0,
          'atleta B no ve ninguna fila de salud');
SELECT is((SELECT count(*)::int FROM api.my_boxes WHERE box_id = 'a1111111-1111-1111-1111-111111111111'), 0,
          'atleta B no ve el box A (aislamiento multi-box)');

RESET ROLE;

-- --- Revocar el consentimiento: el coach deja de ver inmediatamente -----------
UPDATE app.consents SET revoked_at = now()
  WHERE user_id = 'a0000000-0000-0000-0000-000000000003'
    AND box_id  = 'a1111111-1111-1111-1111-111111111111'
    AND type    = 'health_coach';

SELECT set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000002","role":"authenticated","box_roles":[{"box_id":"a1111111-1111-1111-1111-111111111111","role":"coach","status":"active"}]}',
  true);
SET LOCAL ROLE authenticated;

SELECT is((SELECT count(*)::int FROM api.health_coach_view), 0,
          'tras revocar el consentimiento, el coach ya no ve la salud');

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 10_box_isolation_and_consent: superficie api aun no existe.'
\endif
