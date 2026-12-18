#!/usr/bin/env bash
# =============================================================================
# Argos — wrapper operativo de backup para CT108 (ADR-0006).
#
# Por que existe este wrapper (ademas de backup.sh):
#   El NAS Synology (DSM 7.4) BLOQUEA rsync y el subsistema sftp/scp por SSH
#   (`rsync --server` y `sftp` dan "Permission denied / subsystem failed"), asi
#   que la rama rsync de backup.sh NO sirve contra este NAS. Lo que SI funciona
#   es `ssh` ejecutando comandos de shell. Por eso aqui:
#     1) ejecutamos backup.sh con BACKUP_NAS_DEST apuntando a un dir LOCAL, y
#     2) subimos el ultimo stamp al NAS por "cat sobre ssh"
#        (ssh ... 'cat > destino' < fichero), creando el dir remoto y aplicando
#        la retencion en el propio NAS.
#
# Lo ejecuta el cron del host (/etc/cron.d/argos-backup, 03:30). NO corre en CI.
# NINGUN secreto en el repo: todo por variables / infra/compose/.env.
# No se registran datos personales ni de salud en los logs (CLAUDE.md).
# =============================================================================
set -Eeuo pipefail

log() { printf '[%s] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$1"; }
die() { log "ERROR: $1"; exit 1; }

# --- Rutas base (resueltas respecto a la ubicacion del propio script) --------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${ARGOS_ENV_FILE:-$SCRIPT_DIR/../compose/.env}"
BACKUP_SH="$SCRIPT_DIR/backup.sh"

# --- 1. Cargar el entorno desde infra/compose/.env ---------------------------
# Trae POSTGRES_DB, POSTGRES_PASSWORD, BACKUP_ENCRYPTION_KEY (clave PUBLICA age),
# BACKUP_RETENTION_DAYS, etc. El .env vive fuera del repo (600 en el CT).
[ -f "$ENV_FILE" ] || die "no existe el fichero de entorno: $ENV_FILE"
set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

# --- 2. Parametros del transporte al NAS (todo con valores por defecto) -------
# Se pueden sobreescribir desde el entorno; ningun valor es un secreto.
LOCAL_BACKUP_DIR="${LOCAL_BACKUP_DIR:-/opt/argos/backups}"   # destino LOCAL de backup.sh
NAS_SSH_KEY="${NAS_SSH_KEY:-/root/.ssh/argos_nas}"           # clave dedicada en el CT
NAS_SSH_USER="${NAS_SSH_USER:-Tony}"
NAS_SSH_HOST="${NAS_SSH_HOST:-192.168.0.20}"
NAS_SSH_PORT="${NAS_SSH_PORT:-33}"
NAS_DEST_DIR="${NAS_DEST_DIR:-/volume1/docker/argos-backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

# --- 3. Ejecutar backup.sh con destino LOCAL ---------------------------------
# Forzamos el dump contra el Postgres publicado en el loopback del host (el
# contenedor db mapea 5432 a 127.0.0.1). BACKUP_NAS_DEST local => backup.sh usa
# su rama "copia local" (mkdir+cp), no la rama rsync que el NAS rechaza.
export POSTGRES_HOST="127.0.0.1"
export BACKUP_NAS_DEST="$LOCAL_BACKUP_DIR"

mkdir -p "$LOCAL_BACKUP_DIR"
log "ejecutando backup.sh (destino local: $LOCAL_BACKUP_DIR)"
"$BACKUP_SH"

# --- 4. Localizar el stamp recien creado -------------------------------------
# backup.sh crea $BACKUP_NAS_DEST/<STAMP>/*.age. Tomamos el directorio mas nuevo.
STAMP="$(ls -1 "$LOCAL_BACKUP_DIR" | sort | tail -n 1)"
[ -n "$STAMP" ] || die "no se encontro ningun stamp en $LOCAL_BACKUP_DIR"
SRC_DIR="$LOCAL_BACKUP_DIR/$STAMP"
[ -d "$SRC_DIR" ] || die "el stamp $STAMP no es un directorio"
log "ultimo stamp local: $STAMP"

# --- 5. Subir al NAS por "cat sobre ssh" -------------------------------------
# Opciones ssh comunes (clave dedicada, sin passphrase, host ya conocido).
SSH=(ssh -i "$NAS_SSH_KEY" -p "$NAS_SSH_PORT"
     -o BatchMode=yes -o StrictHostKeyChecking=accept-new)
NAS="${NAS_SSH_USER}@${NAS_SSH_HOST}"
REMOTE_STAMP_DIR="$NAS_DEST_DIR/$STAMP"

log "creando directorio remoto en el NAS: $REMOTE_STAMP_DIR"
"${SSH[@]}" "$NAS" "mkdir -p '$REMOTE_STAMP_DIR' && chmod 700 '$NAS_DEST_DIR' '$REMOTE_STAMP_DIR'"

shopt -s nullglob
files=("$SRC_DIR"/*.age)
shopt -u nullglob
[ "${#files[@]}" -gt 0 ] || die "no hay ficheros *.age en $SRC_DIR"

for f in "${files[@]}"; do
  name="$(basename "$f")"
  log "subiendo $name -> NAS"
  # cat-sobre-ssh: el unico transporte que DSM permite por SSH.
  "${SSH[@]}" "$NAS" "cat > '$REMOTE_STAMP_DIR/$name'" < "$f" \
    || die "fallo subiendo $name al NAS"
done

# --- 6. Retencion en el NAS --------------------------------------------------
# Los nombres de stamp son timestamps ordenables (YYYYmmddTHHMMSSZ). Calculamos
# el corte y decidimos QUE borrar AQUI (con awk, portable), y solo ejecutamos el
# `rm -rf` en el NAS. Asi no dependemos de que el shell del NAS (busybox/ash)
# soporte `[ "$a" \< "$b" ]` ni de la semantica de `find -mtime` del busybox.
CUTOFF="$(date -u -d "-${RETENTION_DAYS} days" +%Y%m%dT%H%M%SZ 2>/dev/null \
          || date -u -v-"${RETENTION_DAYS}"d +%Y%m%dT%H%M%SZ)"
log "aplicando retencion en el NAS: se borran stamps anteriores a $CUTOFF"
remote_list="$("${SSH[@]}" "$NAS" "ls -1 '$NAS_DEST_DIR' 2>/dev/null" || true)"
old_stamps="$(printf '%s\n' "$remote_list" \
  | awk -v c="$CUTOFF" '/^[0-9]{8}T[0-9]{6}Z$/ && $0 < c')"
if [ -n "$old_stamps" ]; then
  while IFS= read -r d; do
    [ -n "$d" ] || continue
    log "retencion: borrando $d en el NAS"
    "${SSH[@]}" "$NAS" "rm -rf -- '$NAS_DEST_DIR/$d'" \
      || log "AVISO: no se pudo borrar $d (se reintentara manana)"
  done <<< "$old_stamps"
else
  log "retencion: nada que borrar en el NAS"
fi

log "run-backup completado: stamp $STAMP subido al NAS"
