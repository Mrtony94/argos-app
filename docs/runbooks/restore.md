# Runbook de restauracion desde el Synology NAS — Argos

> **Estado: PROCEDIMIENTO VALIDADO EN LOCAL (2026-12-18).** El ciclo
> backup -> cifrado (age) -> descifrado -> restauracion -> verificacion (puerta RLS) se ha
> ejecutado de verdad en el homelab (CT108; ver registro abajo). **Falta** el ensayo con el
> transporte real al NAS (rsync/SSH puerto 33) para cerrar del todo el criterio de salida de la
> Etapa 0 (ADR-0006). Procedimiento asociado al backup `infra/backup/backup.sh` y a `infra/backup/README.md`.

## Objetivo

Recuperar Argos (base de datos + ficheros de Storage) a partir de una copia cifrada guardada
en el NAS, en un entorno de prueba aislado, y verificar la integridad.

## Requisitos

- La **clave privada age** del backup (custodiada fuera de la VM y del NAS). Sin ella el
  backup NO se puede descifrar: confirmar que esta accesible ANTES de necesitarla.
- `age`, `postgresql-client`, `tar`, acceso de lectura al NAS (SSH clave puerto 33 o montaje).
- Un Postgres de destino limpio (contenedor `db` del compose en un entorno de prueba).

## Pasos

### 1. Localizar y traer la copia

```bash
# Listar copias disponibles en el NAS (carpetas con marca de tiempo UTC)
ls "$BACKUP_NAS_DEST"
# Elegir la fecha a restaurar y copiarla a un directorio de trabajo temporal
STAMP=20260101T033000Z
mkdir -p /tmp/restore && cd /tmp/restore
rsync -az -e "ssh -p 33" "$BACKUP_NAS_DEST/$STAMP/" ./
```

### 2. Descifrar

```bash
# age-key.txt = clave PRIVADA age (NO vive en la VM; traerla solo para esto y borrarla)
age -d -i age-key.txt -o argos-db.dump      argos-db-$STAMP.dump.age
age -d -i age-key.txt -o argos-storage.tgz  argos-storage-$STAMP.tar.gz.age
```

### 3. Restaurar la base de datos

```bash
# Contra un Postgres de PRUEBA (no el de produccion), base de datos limpia:
createdb -h localhost -U postgres argos_restore
pg_restore -h localhost -U postgres -d argos_restore \
  --no-owner --no-privileges --clean --if-exists argos-db.dump
```

### 4. Restaurar los ficheros de Storage

```bash
mkdir -p /opt/argos-restore/storage
tar -xzf argos-storage.tgz -C /opt/argos-restore/storage
```

### 5. Verificar (criterio de aceptacion)

- [ ] `pg_restore` termina sin errores.
- [ ] Recuento de filas de tablas clave coherente con produccion
      (p. ej. `select count(*)` en tablas de `app`/`billing`).
- [ ] **Puerta RLS** pasa sobre la base restaurada:
      `psql -d argos_restore -f infra/ci/rls-check.sql`.
- [ ] El esquema `api` existe y PostgREST levanta contra la base restaurada.
- [ ] Los ficheros de Storage se abren correctamente (muestra aleatoria).
- [ ] Anotar el **RTO** (tiempo hasta servicio) y el **RPO** (antiguedad del ultimo backup).

### 6. Limpieza

```bash
shred -u age-key.txt 2>/dev/null || rm -f age-key.txt
rm -rf /tmp/restore
```

## Registro de pruebas de restauracion

| Fecha | Copia restaurada | Resultado | RTO | RPO | Notas |
|---|---|---|---|---|---|
| 2026-12-18 | 20261218T174510Z | **OK** | 1 s | ~0 (BD recien desplegada, sin datos) | Ensayo **local** en CT108 (sin NAS aun). Verificado: 6 esquemas (`api,app,billing,community,health,private`), 5 vistas en `api`, 8 tablas con RLS, hook `private.custom_access_token_hook` presente; **puerta RLS OK**. 9 avisos no fatales de `pg_restore` (extensiones `pg_cron`/`pgsodium`/`vault` ligadas a la BD `postgres`; `transaction_timeout` por cliente pg17 vs server pg15 -> conviene fijar `postgresql-client-15`). Clave privada age custodiada fuera del CT. |
| _(pendiente)_ | | | | | Ciclo completo con transporte al NAS (rsync/SSH) |

## Riesgos

- **NAS en RAID0 sin redundancia** y backup previo roto (homelab): si el NAS falla, se pierde
  la copia. Valorar copia fuera del NAS (nueva ADR). Ver `infra/backup/README.md`.
- La perdida de la clave privada age inutiliza todas las copias: custodiarla con cuidado.
