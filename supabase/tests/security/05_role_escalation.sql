-- =============================================================================
-- 05 · Sin escalada de rol
-- Amenaza T-05. Matriz §3.1 (box_members). El rol solo cambia por RPC que exige owner.
--
-- Determinista: ningun rol de cliente puede UPDATE/INSERT/DELETE directo sobre box_members;
-- los cambios de membresia/rol van por RPC `security definer`. El JWT lleva el rol firmado
-- por el hook de acceso (no editable por el cliente).
--
-- Tolerante: se omite hasta que exista app.box_members.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (to_regclass('app.box_members') IS NOT NULL) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(4);

SELECT ok(NOT has_table_privilege('authenticated', 'app.box_members', 'UPDATE'),
          'authenticated no puede UPDATE app.box_members (no puede cambiarse el rol)');
SELECT ok(NOT has_table_privilege('authenticated', 'app.box_members', 'INSERT'),
          'authenticated no puede INSERT app.box_members (no se auto-anade con rol)');
SELECT ok(NOT has_table_privilege('authenticated', 'app.box_members', 'DELETE'),
          'authenticated no puede DELETE app.box_members');
SELECT ok(NOT has_table_privilege('anon', 'app.box_members', 'SELECT'),
          'anon no lee app.box_members');

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 05_role_escalation: app.box_members aun no existe (Etapa 0).'
\endif
