-- =============================================================================
-- 00 · RLS activado en TODAS las tablas de los esquemas privados
-- Amenaza T-06 (lectura directa de BD). Matriz §4.2. ADR-0002/0008.
--
-- Tolerante: si todavia no hay ninguna tabla privada (Etapa 0 temprana), se omite.
-- Se activa en cuanto db-backend crea la primera tabla en app/health/billing/community/private.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT EXISTS (
  SELECT 1
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relkind IN ('r','p')
    AND n.nspname IN ('app','health','billing','community','private')
) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(1);

-- Ninguna tabla ordinaria/particionada de un esquema privado puede tener RLS desactivado.
SELECT is_empty(
  $$ SELECT format('%I.%I', n.nspname, c.relname)
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind IN ('r','p')
        AND n.nspname IN ('app','health','billing','community','private')
        AND c.relrowsecurity = false $$,
  'Todas las tablas de esquemas privados tienen RLS activado (defensa en profundidad)'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 00_rls_enabled: aun no hay tablas en esquemas privados (Etapa 0).'
\endif
