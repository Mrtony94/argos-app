#!/usr/bin/env bash
# =============================================================================
# Argos — copia de seguridad al Synology NAS (ADR-0006). NO SE EJECUTA EN CI NI
# DESDE EL REPO. Lo ejecuta un cron del host de la VM Argos (ver infra/backup/README.md).
#
# Hace: pg_dump de Postgres + snapshot de los ficheros de Storage, cifra el resultado
# (age) y lo copia al NAS. NINGUN secreto en el repo: todo por variables de entorno.
# No registra datos personales ni de salud en los logs (CLAUDE.md).
# =============================================================================
set -Eeuo pipefail

# --- Configuracion (todo por entorno; ver /.env.example) ---------------------
: "${POSTGRES_HOST:=db}"
: "${POSTGRES_PORT:=5432}"
: "${POSTGRES_DB:?Falta POSTGRES_DB}"
: "${POSTGRES_PASSWORD:?Falta POSTGRES_PASSWORD}"
: "${BACKUP_NAS_DEST:?Falta BACKUP_NAS_DEST (destino en el NAS)}"
: "${BACKUP_ENCRYPTION_KEY:?Falta BACKUP_ENCRYPTION_KEY (clave publica age)}"
: "${BACKUP_RETENTION_DAYS:=30}"

STORAGE_DIR="${STORAGE_DIR:-/opt/argos/infra/compose/volumes/storage}"
WORK_DIR="$(mktemp -d)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
trap 'rm -rf "$WORK_DIR"' EXIT

log() { printf '[%s] %s\n' "$(date -u +%H:%M:%S)" "$1"; }

# --- 1. Volcado de la base de datos -----------------------------------------
log "pg_dump de la base de datos"
DUMP_FILE="$WORK_DIR/argos-db-$STAMP.dump"
PGPASSWORD="$POSTGRES_PASSWORD" pg_dump \
  --host="$POSTGRES_HOST" --port="$POSTGRES_PORT" \
  --username=postgres --dbname="$POSTGRES_DB" \
  --format=custom --compress=9 --no-owner --no-privileges \
  --file="$DUMP_FILE"

# --- 2. Snapshot de ficheros de Storage -------------------------------------
log "empaquetado de Storage"
STORAGE_FILE="$WORK_DIR/argos-storage-$STAMP.tar.gz"
if [ -d "$STORAGE_DIR" ]; then
  tar -czf "$STORAGE_FILE" -C "$STORAGE_DIR" .
else
  log "AVISO: no existe $STORAGE_DIR; se omite el snapshot de ficheros"
  STORAGE_FILE=""
fi

# --- 3. Cifrado (age) -------------------------------------------------------
# Cifrado en reposo. La clave privada NO vive en la VM ni en el NAS: se guarda aparte
# (gestor de secretos / papel) y solo se usa en la restauracion (infra/backup/README.md).
log "cifrado del volcado"
age -r "$BACKUP_ENCRYPTION_KEY" -o "$DUMP_FILE.age" "$DUMP_FILE"
rm -f "$DUMP_FILE"
if [ -n "$STORAGE_FILE" ]; then
  age -r "$BACKUP_ENCRYPTION_KEY" -o "$STORAGE_FILE.age" "$STORAGE_FILE"
  rm -f "$STORAGE_FILE"
fi

# --- 4. Copia al NAS --------------------------------------------------------
# Transporte seguro: el NAS se accede por SSH/rsync (clave) o por un recurso ya montado.
# BACKUP_NAS_DEST puede ser "user@nas:/ruta" (rsync) o una ruta local montada.
log "copia al Synology NAS"
DEST="$BACKUP_NAS_DEST/$STAMP"
if [[ "$BACKUP_NAS_DEST" == *"@"*:* ]]; then
  rsync -az --mkpath -e "ssh -p ${BACKUP_NAS_SSH_PORT:-33}" "$WORK_DIR"/*.age "$DEST/"
else
  mkdir -p "$DEST"
  cp "$WORK_DIR"/*.age "$DEST/"
fi

# --- 5. Retencion -----------------------------------------------------------
log "aplicando retencion de ${BACKUP_RETENTION_DAYS} dias"
# Solo para destino local montado; para rsync, aplicar la retencion en el NAS.
if [[ "$BACKUP_NAS_DEST" != *"@"*:* ]]; then
  find "$BACKUP_NAS_DEST" -mindepth 1 -maxdepth 1 -type d -mtime "+$BACKUP_RETENTION_DAYS" \
    -exec rm -rf {} +
fi

# --- 6. Notificacion a Telegram (ADR-0005) ----------------------------------
if [ -n "${TELEGRAM_BOT_TOKEN:-}" ] && [ -n "${TELEGRAM_CHAT_ID:-}" ]; then
  curl -fsS -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" \
    --data-urlencode "text=Argos backup OK: ${STAMP}" >/dev/null || \
    log "AVISO: no se pudo notificar a Telegram"
fi

log "backup completado: $STAMP"
