# Runbook de restauracion desde el Synology NAS — Argos

> **Estado: PENDIENTE DE PRUEBA REAL.** Criterio de salida de la Etapa 0 (ADR-0006): esta
> restauracion debe ejecutarse de verdad y marcarse como probada antes de cerrar la etapa.
> Procedimiento asociado al backup `infra/backup/backup.sh` y a `infra/backup/README.md`.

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
| _(pendiente)_ | | | | | Primera prueba real para cerrar la Etapa 0 |

## Riesgos

- **NAS en RAID0 sin redundancia** y backup previo roto (homelab): si el NAS falla, se pierde
  la copia. Valorar copia fuera del NAS (nueva ADR). Ver `infra/backup/README.md`.
- La perdida de la clave privada age inutiliza todas las copias: custodiarla con cuidado.
