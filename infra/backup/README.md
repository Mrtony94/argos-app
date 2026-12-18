# Copias de seguridad al Synology NAS — Argos (ADR-0006)

> Runbook. El script `backup.sh` NO se ejecuta desde el repo ni en CI: lo programa un cron
> del host de la VM Argos. La **restauracion** se documenta y prueba en
> `docs/runbooks/restore.md` (criterio de salida de la Etapa 0).

## Que copia

- **Base de datos:** `pg_dump` en formato `custom` comprimido.
- **Ficheros (Storage):** `tar.gz` del volumen de Storage.
- Ambos **cifrados con `age`** antes de salir de la VM (cifrado en reposo y transporte).

## Requisitos en la VM

- `postgresql-client` (pg_dump), `age`, `rsync`, `curl`, `bash`.
- Clave `age`: se genera un par (`age-keygen`). La **clave publica** va en
  `BACKUP_ENCRYPTION_KEY` (cifra). La **clave privada** NO se guarda en la VM ni en el NAS:
  se custodia aparte (gestor de secretos / copia en papel) y solo se usa al restaurar.
- Acceso al NAS: por SSH con clave (Synology DS923+ en la LAN, SSH por clave en el puerto 33)
  o por un recurso NFS/SMB ya montado en la VM.

## Variables (ver /.env.example)

| Variable | Para que |
|---|---|
| `POSTGRES_DB`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT` | Conexion a Postgres |
| `BACKUP_NAS_DEST` | Destino: `user@nas:/ruta` (rsync) o ruta local montada |
| `BACKUP_NAS_SSH_PORT` | Puerto SSH del NAS (por defecto 33) |
| `BACKUP_ENCRYPTION_KEY` | Clave **publica** age para cifrar |
| `BACKUP_RETENTION_DAYS` | Dias de retencion (por defecto 30) |
| `STORAGE_DIR` | Ruta del volumen de Storage en la VM |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Aviso de exito/fallo (ADR-0005) |

## Programacion (cron del host)

```cron
# Backup diario a las 03:30; carga el entorno desde /opt/argos/.env
30 3 * * * set -a; . /opt/argos/.env; set +a; /opt/argos/infra/backup/backup.sh >> /var/log/argos-backup.log 2>&1
```

Retencion para registros de salud: el spec exige conservar 5 anos; la politica fina
(que se borra y cuando) la define `db-backend`/`security-privacy`. Este backup es la copia
operativa; el borrado por retencion legal se gestiona en la base de datos.

## Politica de retencion

- Diario con retencion de 30 dias por defecto (ajustable con `BACKUP_RETENTION_DAYS`).
- Volcado semanal de larga duracion: se recomienda una carpeta aparte en el NAS con
  retencion mayor (pendiente de afinar con Tony).

## Riesgo abierto (del homelab)

El NAS esta en **RAID0 sin redundancia** y con un backup previo roto. Una sola copia en el
NAS NO es suficiente a largo plazo. Acciones recomendadas (nueva ADR):

- Revisar la resiliencia del NAS (RAID con redundancia o disco espejo).
- Anadir una copia **fuera del NAS** (segundo destino: disco externo / 3-2-1).

## Comprobar que funciona

- Tras el primer cron, verificar que aparecen `*.age` en el NAS con la fecha del dia.
- Llega el aviso de Telegram "Argos backup OK".
- **Probar la restauracion** siguiendo `docs/runbooks/restore.md` (obligatorio para cerrar
  la Etapa 0).
