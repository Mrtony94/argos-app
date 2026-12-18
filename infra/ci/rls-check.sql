-- =============================================================================
-- Puerta de seguridad RLS (CI). Falla si alguna tabla de un esquema PRIVADO no tiene
-- Row Level Security activado (ADR-0002/0008: ninguna tabla sin RLS, defensa en profundidad).
--
-- Lo ejecuta .github/workflows/ci.yml contra una base efimera tras aplicar las migraciones
-- de db-backend. Si no hay tablas todavia (Etapa 0 temprana), no falla: la puerta se activa
-- en cuanto db-backend crea las tablas privadas.
--
-- Esquemas privados segun la arquitectura: app, health, billing, community, private.
-- El esquema `api` son vistas/funciones (no tablas base) y queda fuera del chequeo.
-- =============================================================================

do $$
declare
  offenders text;
begin
  select string_agg(format('%I.%I', n.nspname, c.relname), ', ' order by n.nspname, c.relname)
    into offenders
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where c.relkind in ('r', 'p')                 -- tablas ordinarias y particionadas
    and n.nspname in ('app', 'health', 'billing', 'community', 'private')
    and c.relrowsecurity = false;               -- RLS NO activado

  if offenders is not null then
    raise exception 'PUERTA RLS: tablas sin RLS en esquemas privados: %', offenders;
  end if;

  raise notice 'PUERTA RLS: OK (todas las tablas de esquemas privados tienen RLS activado)';
end $$;
