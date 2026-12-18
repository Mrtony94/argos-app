# Copias de seguridad al Synology NAS — Argos (ADR-0006)

> Runbook. Los scripts NO se ejecutan desde el repo ni en CI: los programa un cron del host
> (CT108 `argos`). El **punto de entrada operativo es `run-backup.sh`** (ver mas abajo), que
> envuelve a `backup.sh`. La **restauracion** se documenta y prueba en
> `docs/runbooks/restore.md` (criterio de salida de la Etapa 0).

## Que copia

- **Base de datos:** `pg_dump` en formato `custom` comprimido.
- **Ficheros (Storage):** `tar.gz` del volumen de Storage.
- Ambos **cifrados con `age`** antes de salir del host (cifrado en reposo y transporte).

## Transporte al NAS: `cat`-sobre-ssh (NO rsync ni sftp/scp)

**El NAS Synology (DSM 7.4) BLOQUEA rsync y el subsistema sftp/scp por SSH.** `ssh` ejecutando
comandos de shell SI funciona, pero `rsync --server` y el subsistema `sftp` dan *Permission
denied / subsystem failed*. Por eso la rama rsync de `backup.sh` **no sirve** contra este NAS.

El flujo operativo real (probado de punta a punta en CT108) es:

1. **`run-backup.sh`** ejecuta `backup.sh` con `BACKUP_NAS_DEST` apuntando a un **directorio
   LOCAL** (`/opt/argos/backups`): `backup.sh` hace el dump, lo cifra con `age` y lo deja en
   `/opt/argos/backups/<STAMP>/`.
2. **`run-backup.sh`** sube ese ultimo `<STAMP>` al NAS por **`cat`-sobre-ssh**
   (`ssh … "cat > destino/fichero" < local`), creando el directorio remoto y aplicando la
   retencion (`BACKUP_RETENTION_DAYS`) en el propio NAS.

Parametros del transporte (todos con valor por defecto, ninguno es secreto; se pueden
sobreescribir por entorno): clave SSH dedicada `/root/.ssh/argos_nas` (autorizada en el NAS y
**restringida con `from="192.168.0.150"`**), destino `Tony@192.168.0.20:/volume1/docker/argos-backups`,
puerto `33`.

> Alternativa si algun dia se prefiere rsync: activar el servicio rsync propio del NAS (no el
> `rsync` por SSH, que DSM capa). De momento el transporte oficial es `cat`-sobre-ssh.

## Requisitos en el host (CT108)

- **`postgresql-client-15`** (pg_dump/pg_restore), `age`, `ssh`, `curl`, `bash`.
  > **Fijar la version 15 a proposito.** Debian 13 trae el cliente **pg17**; funciona contra un
  > servidor pg15, pero el dump incluye `SET transaction_timeout` que **pg15 no conoce** y da
  > avisos en el restore. El servidor es `supabase/postgres` (Postgres **15**), asi que el
  > cliente debe ser el **15** para que dump y restore casen sin avisos.
- Clave `age`: se genera un par (`age-keygen`). La **clave publica** va en
  `BACKUP_ENCRYPTION_KEY` del `.env` (cifra). La **clave privada** NO se guarda en el host ni en
  el NAS: se **custodia fuera del homelab** (en la maquina de Antonio). Solo se trae al host
  para una restauracion y **se borra despues** (ver `docs/runbooks/restore.md`).
- Acceso al NAS: SSH por clave en el puerto 33 (Synology DS923+ en la LAN). Ver la seccion de
  transporte: solo `cat`-sobre-ssh.

## Variables (ver /.env.example e `infra/compose/.env` en el host)

`run-backup.sh` sourcea `infra/compose/.env` por si solo; no hace falta `set -a` en el cron.

| Variable | Para que |
|---|---|
| `POSTGRES_DB`, `POSTGRES_PASSWORD` | Conexion a Postgres (del `.env`) |
| `POSTGRES_HOST` | Lo fija `run-backup.sh` a `127.0.0.1` (loopback del host) |
| `BACKUP_ENCRYPTION_KEY` | Clave **publica** age para cifrar |
| `BACKUP_RETENTION_DAYS` | Dias de retencion (por defecto 30) |
| `BACKUP_NAS_DEST` | Lo fija `run-backup.sh` al dir **local** `/opt/argos/backups` |
| `LOCAL_BACKUP_DIR` | Dir local de staging (por defecto `/opt/argos/backups`) |
| `NAS_SSH_KEY` | Clave SSH dedicada (por defecto `/root/.ssh/argos_nas`) |
| `NAS_SSH_USER`, `NAS_SSH_HOST`, `NAS_SSH_PORT` | Por defecto `Tony` / `192.168.0.20` / `33` |
| `NAS_DEST_DIR` | Destino en el NAS (por defecto `/volume1/docker/argos-backups`) |
| `STORAGE_DIR` | Ruta del volumen de Storage en el host |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Aviso de exito/fallo (ADR-0005) |

## Programacion (cron del host)

El cron vive en **`/etc/cron.d/argos-backup`** y corre a las **03:30** cada dia:

```cron
# /etc/cron.d/argos-backup — backup diario de Argos al NAS (cat-sobre-ssh).
# run-backup.sh sourcea infra/compose/.env por si mismo.
30 3 * * * root /opt/argos/infra/backup/run-backup.sh >> /var/log/argos-backup.log 2>&1
```

> Los `.sh` deben estar en **LF** en el host: ver `.gitattributes` (`*.sh text eol=lf`). La
> copia inicial llego con CRLF y `backup.sh` fallo en `set -o pipefail` por el `\r`.

Retencion para registros de salud: el spec exige conservar 5 anos; la politica fina
(que se borra y cuando) la define `db-backend`/`security-privacy`. Este backup es la copia
operativa; el borrado por retencion legal se gestiona en la base de datos.

## Politica de retencion

- Diario con retencion de 30 dias por defecto (ajustable con `BACKUP_RETENTION_DAYS`).
- Volcado semanal de larga duracion: se recomienda una carpeta aparte en el NAS con
  retencion mayor (pendiente de afinar con Tony).

## Riesgo abierto (del homelab)

El NAS esta en **RAID0 sin redundancia** y con un backup previo roto. Una sola copia en el
NAS NO es suficiente a largo plazo (hoy el destino es unico). Acciones:

- Revisar la resiliencia del NAS (RAID con redundancia o disco espejo).
- Copia **off-site 3-2-1** a un nodo remoto en la tailnet (**ADR-0011**, aceptada): bloqueada
  por hardware (hace falta Raspberry Pi/mini-NAS en otra ubicacion). Cuando exista, se anade a
  `run-backup.sh` un 2.o destino con el mismo transporte `cat`-sobre-ssh y su propia retencion,
  y se prueba la restauracion desde el off-site (`docs/runbooks/restore.md`).

## Comprobar que funciona

- Tras el primer cron, verificar que aparecen `*.age` en el NAS con la fecha del dia.
- Llega el aviso de Telegram "Argos backup OK".
- **Probar la restauracion** siguiendo `docs/runbooks/restore.md` (obligatorio para cerrar
  la Etapa 0).
