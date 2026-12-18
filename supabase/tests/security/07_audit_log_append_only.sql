-- =============================================================================
-- 07 · Auditoria de solo anadir (append-only)
-- Matriz §3.5. Spec §5 «registro de auditoria de solo anadir». Soporta la deteccion de
-- ataques (spec §8): accesos a salud, cambios de rol, pagos, exportaciones.
--
-- Determinista: nadie (ni roles de cliente ni, en operacion normal, service_role) puede
-- UPDATE/DELETE sobre private.audit_log; se rellena por trigger. anon/authenticated no leen.
--
-- Tolerante: se omite hasta que exista private.audit_log.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (to_regclass('private.audit_log') IS NOT NULL) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(4);

SELECT ok(NOT has_table_privilege('authenticated', 'private.audit_log', 'UPDATE'),
          'authenticated no puede UPDATE private.audit_log');
SELECT ok(NOT has_table_privilege('authenticated', 'private.audit_log', 'DELETE'),
          'authenticated no puede DELETE private.audit_log');
SELECT ok(NOT has_table_privilege('authenticated', 'private.audit_log', 'SELECT'),
          'authenticated no lee private.audit_log directamente (solo vista api de auditoria)');
-- RLS activado tambien aqui (defensa en profundidad).
SELECT ok(
  (SELECT c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='private' AND c.relname='audit_log'),
  'private.audit_log tiene RLS activado'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 07_audit_log_append_only: private.audit_log aun no existe (Etapa 0).'
\endif
