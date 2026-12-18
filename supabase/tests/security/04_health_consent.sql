-- =============================================================================
-- 04 · Salud: acceso del coach solo por vista, con consentimiento y a quien atiende
-- Amenaza T-01 (coach ve salud de otro box / sin consentimiento). Matriz §3.2.
-- Spec §4 «datos de salud aparte».
--
-- Parte determinista: health.* no da acceso directo a ningun rol de cliente; el coach solo
-- tiene la vista `health.coach_view` (sin texto libre). Existen la vista y la tabla consents.
-- Parte a nivel de datos (consentimiento vigente + coach_ref_id + revocacion borra en <24h):
-- la codifican los pgTAP por rol de db-backend y el cron de borrado. Contrato aqui.
--
-- Tolerante: se omite hasta que exista health.health_flags.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (to_regclass('health.health_flags') IS NOT NULL) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(5);

-- Ningun rol de cliente lee health_flags directamente.
SELECT ok(NOT has_table_privilege('anon',          'health.health_flags', 'SELECT'),
          'anon no lee health.health_flags');
SELECT ok(NOT has_table_privilege('authenticated', 'health.health_flags', 'SELECT'),
          'authenticated no lee health.health_flags (solo el propio socio via api/RPC)');

-- El coach accede por la vista coach_view (zona + restricciones, sin notas), no por la tabla.
SELECT ok(
  to_regclass('health.coach_view') IS NOT NULL OR to_regclass('api.health_coach_view') IS NOT NULL,
  'existe la vista coach_view (zona/restricciones, sin texto libre) para el coach'
);

-- La vista del coach NO expone columnas de texto libre cifrado (avoid/allowed/notes).
SELECT is_empty(
  $$ SELECT column_name
       FROM information_schema.columns
      WHERE table_schema IN ('health','api')
        AND table_name   IN ('coach_view','health_coach_view')
        AND column_name  IN ('avoid','allowed','notes','note') $$,
  'coach_view no expone texto libre clinico (avoid/allowed/notes)'
);

-- Existe el registro de consentimientos que gobierna el acceso de salud.
SELECT ok(
  to_regclass('private.consents') IS NOT NULL OR to_regclass('app.consents') IS NOT NULL,
  'existe la tabla consents (tipo/version/fecha/revocacion) que gobierna el acceso de salud'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 04_health_consent: health.health_flags aun no existe (Etapa 0).'
\endif
