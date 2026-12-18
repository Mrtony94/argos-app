# ADR-0006: Copias de seguridad en Synology NAS

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)

## Contexto

Al auto-alojar (ADR-0001) la responsabilidad de las copias es propia. El propietario tiene
un Synology DS923+ en la red local. El spec exige una **restauración probada** documentada
como criterio de salida de la Etapa 0.

## Decisión

Las copias de seguridad van al **Synology NAS**:

- Base de datos: `pg_dump` periódico (según política de retención del spec; registros de
  salud se conservan 5 años) hacia el NAS.
- Ficheros (Storage/Supabase): sincronización periódica al NAS.
- Cifrado en reposo y transporte.

## Consecuencias

- `devops` implementa el job de backup (pg_cron / cron del host) y lo apunta al NAS.
- Debe documentarse y **probarse** la restauración en `docs/runbooks/restore.md` antes de
  cerrar la Etapa 0.
- **Decidido (2026-12-18):** por ahora **una sola copia en el NAS**; ampliar a una copia
  fuera del NAS se valorará más adelante. El riesgo del NAS (RAID0 sin redundancia, backup
  previo roto — ver homelab) queda **aceptado conscientemente** por ahora.

## Alternativas consideradas

- **S3 EU gestionado:** descartado por preferencia de auto-alojado.
