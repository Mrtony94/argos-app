-- =============================================================================
-- 03 · Aislamiento multi-box (prueba de dos boxes)
-- Amenazas T-01/T-04. Matriz §1 y §3. Spec §4 «prueba de dos boxes».
--
-- Parte determinista (se activa con las tablas): el cliente no tiene acceso directo a las
-- tablas de datos de box; el acceso de lectura va por vistas de `api` que filtran por box.
-- Parte a nivel de datos (crear box A y box B, impersonar y comprobar que A no ve B):
-- la codifica `db-backend` en sus pgTAP por rol una vez definido el hook de acceso y la
-- forma exacta del claim de box/rol en el JWT (ADR-0008). Aqui dejamos el contrato y los
-- asserts estructurales honestos.
--
-- Tolerante: se omite hasta que existan app.boxes, app.box_members y app.results.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (
  to_regclass('app.boxes') IS NOT NULL
  AND to_regclass('app.box_members') IS NOT NULL
  AND to_regclass('app.results') IS NOT NULL
) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(3);

-- El socio no lee resultados por la tabla: sin SELECT directo para authenticated.
SELECT ok(
  NOT has_table_privilege('authenticated', 'app.results', 'SELECT'),
  'authenticated no puede SELECT directo sobre app.results (lectura solo por vista api)'
);

-- La pertenencia a box no se lee por la tabla directamente.
SELECT ok(
  NOT has_table_privilege('authenticated', 'app.box_members', 'SELECT'),
  'authenticated no puede SELECT directo sobre app.box_members (solo por vista api)'
);

-- Debe existir la superficie de lectura filtrada por box en `api` (nombre a confirmar por
-- db-backend; probamos los candidatos del contrato). Si falta, el test falla para avisar.
SELECT ok(
  to_regclass('api.my_results') IS NOT NULL
  OR to_regclass('api.results') IS NOT NULL,
  'existe una vista api (my_results/results) como unica superficie de lectura de resultados'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 03_two_box_isolation: faltan tablas de box (Etapa 0). La prueba de datos A/B la activa db-backend.'
\endif
