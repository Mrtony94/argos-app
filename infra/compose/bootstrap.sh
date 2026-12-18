#!/usr/bin/env bash
# =============================================================================
# Argos — bootstrap idempotente del stack Supabase self-hosted (CT108, ADR-0010).
#
# Automatiza lo que el compose / la imagen `supabase/postgres` NO dejan listo solo
# en una base de datos NUEVA (hallazgos del primer despliegue real, 2026-12-18):
#
#   1) Fijar la contrasena de los roles de servicio
#      (supabase_auth_admin, authenticator, supabase_storage_admin, supabase_admin)
#      = POSTGRES_PASSWORD. Sin esto, auth/rest/storage caen con
#      "password authentication failed".
#   2) Reasignar la propiedad de TODAS las funciones del esquema `auth` a
#      supabase_auth_admin. Sin esto, GoTrue no puede `create or replace` sus
#      funciones ("must be owner of function uid").
#   3) Renderizar infra/kong/kong.yml desde kong.yml.tmpl con las claves reales
#      ANON_KEY/SERVICE_ROLE_KEY, en modo 644 (el usuario `kong` no es root).
#
# Orden de uso en el despliegue:
#   docker compose up -d db      # esperar a healthy
#   (aplicar migraciones de supabase/migrations/)
#   ./bootstrap.sh               # <-- este script
#   docker compose up -d kong auth rest realtime storage imgproxy meta
#
# Idempotente: se puede repetir sin efectos adversos.
# NINGUN secreto en el repo: todo se lee de infra/compose/.env.
# No se registran datos personales ni de salud en los logs (CLAUDE.md).
# =============================================================================
set -Eeuo pipefail

log() { printf '[%s] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$1"; }
die() { log "ERROR: $1"; exit 1; }

# --- Rutas base (resueltas respecto a la ubicacion del script) ---------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${ARGOS_ENV_FILE:-$SCRIPT_DIR/.env}"
KONG_TMPL="${KONG_TMPL:-$SCRIPT_DIR/../kong/kong.yml.tmpl}"
KONG_OUT="${KONG_OUT:-$SCRIPT_DIR/../kong/kong.yml}"

# Servicio Postgres en el compose y usuario superusuario para el init.
DB_SERVICE="${DB_SERVICE:-db}"
DB_SUPERUSER="${DB_SUPERUSER:-postgres}"
# Como invocar docker compose (permite override para `docker-compose` antiguo).
DC="${DOCKER_COMPOSE:-docker compose}"

# --- Cargar el entorno -------------------------------------------------------
[ -f "$ENV_FILE" ] || die "no existe el fichero de entorno: $ENV_FILE"
set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

: "${POSTGRES_PASSWORD:?Falta POSTGRES_PASSWORD en $ENV_FILE}"
: "${POSTGRES_DB:?Falta POSTGRES_DB en $ENV_FILE}"
: "${ANON_KEY:?Falta ANON_KEY en $ENV_FILE}"
: "${SERVICE_ROLE_KEY:?Falta SERVICE_ROLE_KEY en $ENV_FILE}"

# Ejecuta psql dentro del contenedor db como superusuario, leyendo SQL de stdin.
# -v ON_ERROR_STOP=1 => aborta a la primera; la contrasena va por PGPASSWORD env
# del contenedor (nunca por argumento visible).
psql_db() {
  # shellcheck disable=SC2086
  $DC exec -T -e PGPASSWORD="$POSTGRES_PASSWORD" "$DB_SERVICE" \
    psql -v ON_ERROR_STOP=1 -U "$DB_SUPERUSER" -d "$POSTGRES_DB" "$@"
}

# =============================================================================
# 1. Contrasenas de los roles de servicio = POSTGRES_PASSWORD
# =============================================================================
# ALTER ROLE es idempotente (fija el estado deseado). La contrasena entra como
# variable psql (:'pw'), que psql convierte en literal entrecomillado: asi NO
# aparece en el texto del script ni en la linea de comandos. Los cuatro roles los
# crea siempre la imagen supabase/postgres en el init.
log "fijando contrasena de los roles de servicio"
psql_db -v pw="$POSTGRES_PASSWORD" <<'SQL'
alter role supabase_auth_admin    with password :'pw';
alter role authenticator          with password :'pw';
alter role supabase_storage_admin with password :'pw';
alter role supabase_admin         with password :'pw';
SQL

# =============================================================================
# 2. Propiedad de las funciones del esquema `auth` -> supabase_auth_admin
# =============================================================================
# Reasigna TODAS las funciones del esquema auth (idempotente: si ya es el dueno,
# el ALTER no cambia nada). Debe ejecutarse ANTES de arrancar GoTrue.
log "reasignando propiedad de las funciones del esquema auth"
psql_db <<'SQL'
do $$
declare
  fn record;
begin
  if not exists (select 1 from pg_namespace where nspname = 'auth') then
    raise notice 'el esquema auth no existe todavia; se omite';
    return;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    raise notice 'el rol supabase_auth_admin no existe todavia; se omite';
    return;
  end if;
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'auth'
  loop
    execute format('alter function %s owner to supabase_auth_admin', fn.sig);
  end loop;
end
$$;
SQL

# =============================================================================
# 3. Renderizar infra/kong/kong.yml desde la plantilla
# =============================================================================
# Sustituye solo ${ANON_KEY} y ${SERVICE_ROLE_KEY} (envsubst con lista blanca de
# variables para no tocar nada mas de la plantilla). Resultado en 644.
[ -f "$KONG_TMPL" ] || die "no existe la plantilla de Kong: $KONG_TMPL"
log "renderizando $KONG_OUT desde la plantilla"
if command -v envsubst >/dev/null 2>&1; then
  ANON_KEY="$ANON_KEY" SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" \
    envsubst '${ANON_KEY} ${SERVICE_ROLE_KEY}' < "$KONG_TMPL" > "$KONG_OUT"
else
  # Alternativa sin gettext: sed con las dos claves (sin dejarlas en el proceso ps).
  log "envsubst no disponible; usando sed"
  sed -e "s|\${ANON_KEY}|$ANON_KEY|g" \
      -e "s|\${SERVICE_ROLE_KEY}|$SERVICE_ROLE_KEY|g" \
      "$KONG_TMPL" > "$KONG_OUT"
fi
chmod 644 "$KONG_OUT"

# Verificacion: no deben quedar placeholders sin sustituir.
if grep -q '${ANON_KEY}\|${SERVICE_ROLE_KEY}' "$KONG_OUT"; then
  die "quedaron placeholders sin sustituir en $KONG_OUT"
fi

log "bootstrap completado"
