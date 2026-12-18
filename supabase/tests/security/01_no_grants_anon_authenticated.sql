-- =============================================================================
-- 01 · Sin privilegios directos a anon/authenticated sobre tablas privadas
-- Amenaza T-06. Matriz §2 y §4.1. El cliente solo accede via `api` (vistas/RPC).
--
-- Tolerante: se omite si aun no hay tablas privadas.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT EXISTS (
  SELECT 1
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relkind IN ('r','p','v')
    AND n.nspname IN ('app','health','billing','community','private')
) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(1);

-- Ningun privilegio (SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER) concedido
-- directamente a los roles de cliente sobre objetos de esquemas privados.
SELECT is_empty(
  $$ SELECT format('%s -> %I.%I (%s)', g.grantee, n.nspname, c.relname, g.privilege_type)
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) g
       JOIN pg_roles r ON r.oid = g.grantee
      WHERE c.relkind IN ('r','p','v')
        AND n.nspname IN ('app','health','billing','community','private')
        AND r.rolname IN ('anon','authenticated') $$,
  'anon/authenticated no tienen ningun privilegio directo sobre tablas/vistas privadas'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 01_no_grants_anon_authenticated: aun no hay objetos privados (Etapa 0).'
\endif
