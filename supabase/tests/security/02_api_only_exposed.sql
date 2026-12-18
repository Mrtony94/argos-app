-- =============================================================================
-- 02 · Solo el esquema `api` es superficie de cliente; pg_graphql desactivado
-- Amenaza T-06. ADR-0002/0008. PostgREST arranca con PGRST_DB_SCHEMAS=api.
--
-- Nota: PGRST_DB_SCHEMAS es configuracion de PostgREST (devops), no comprobable solo con
-- SQL. Aqui verificamos lo comprobable en BD: (a) existe el esquema `api`, (b) los esquemas
-- privados NO conceden USAGE a anon/authenticated, (c) pg_graphql no esta instalado (o, si lo
-- esta, se deja constancia para revision). La verificacion de PGRST_DB_SCHEMAS la hace la
-- puerta de devops en CI/despliegue (ver docs/requests/devops.md).
--
-- Tolerante: se omite hasta que exista el esquema `api`.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (to_regnamespace('api') IS NOT NULL) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(3);

-- (a) El esquema `api` existe.
SELECT has_schema('api', 'El esquema api existe (unica superficie expuesta por PostgREST)');

-- (b) Los esquemas privados no conceden USAGE a los roles de cliente.
SELECT is_empty(
  $$ SELECT n.nspname || ' -> ' || r.rolname
       FROM pg_namespace n
       CROSS JOIN LATERAL aclexplode(COALESCE(n.nspacl, acldefault('n', n.nspowner))) g
       JOIN pg_roles r ON r.oid = g.grantee
      WHERE n.nspname IN ('app','health','billing','community','private')
        AND r.rolname IN ('anon','authenticated')
        AND g.privilege_type = 'USAGE' $$,
  'anon/authenticated no tienen USAGE sobre esquemas privados'
);

-- (c) pg_graphql no esta instalado (superficie de exploracion de esquema). Si se instalara a
-- proposito, cambiar este assert y documentarlo en el modelo de amenazas.
SELECT ok(
  NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_graphql'),
  'pg_graphql desactivado (sin exploracion del esquema); revisar si se activa a proposito'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 02_api_only_exposed: el esquema api aun no existe (Etapa 0).'
\endif
