# infra/ — stack auto-alojado de Argos

> Andamiaje de la Etapa 0 · Cimientos. Estos ficheros **NO se ejecutan desde el repo ni en
> CI**: describen el despliegue 100% auto-alojado (ADR-0001). El aprovisionamiento real (crear
> la VM, arrancar el stack, DNS/tunel, backups) lo hace Tony en el homelab siguiendo este
> runbook. Las ADR prevalecen sobre el spec (CLAUDE.md).

## Mapa de la carpeta

| Ruta | Que es |
|---|---|
| `compose/docker-compose.yml` | Stack Supabase self-hosted + GlitchTip + Umami (variante ligera) |
| `kong/kong.yml` | Config declarativa del gateway Kong (solo `api` via PostgREST) |
| `proxy/Caddyfile` | Proxy reverso en la VM |
| `proxy/cloudflare.md` | DNS + tunel Cloudflare para `*.argos.mrtony.net` (ADR-0004) |
| `web/Dockerfile` | Imagen Next.js (`output: standalone`) |
| `backup/backup.sh` + `backup/README.md` | Copias al Synology NAS, cifradas (ADR-0006) |
| `ci/rls-check.sql` | Puerta RLS que usa la CI |

## Topologia (resumen de overview.md §7)

```
Internet -> Cloudflare (DNS + TLS + tunel) -> Caddy (VM Argos) -> { web:3000, kong:8000 }
Kong -> { auth, rest(solo api), realtime, storage, functions, studio }
Postgres 15 + PostGIS + pg_cron + Vault  <-  rest/auth/realtime/storage/functions
Observabilidad: GlitchTip + Umami (en la VM) · Uptime Kuma (ya en el homelab)
Backups -> Synology NAS (cifrados) · Alertas -> Telegram
```

## Despliegue (runbook)

1. **Crear la VM** dedicada en Proxmox (no CT, ADR-0001) con Docker + Docker Compose.
   Ver el checkpoint de RAM mas abajo.
2. **Clonar** el repo en la VM (p. ej. `/opt/argos`).
3. **Secretos:** copiar `/.env.example` a `/opt/argos/.env` y rellenar los valores
   (generados de forma segura). NUNCA commitear `.env`. Los secretos de datos usados en SQL
   van en **Vault** de Supabase, no en `.env`.
4. **Base de datos:** `db-backend` aporta las migraciones en `supabase/migrations` (esquemas
   privados + `api` + RLS + hook de acceso). Se aplican al arrancar `db`.
5. **Arrancar el stack:**
   ```bash
   cd /opt/argos/infra/compose
   docker compose --env-file /opt/argos/.env up -d
   ```
6. **Proxy + Cloudflare:** desplegar Caddy con `proxy/Caddyfile` y anadir las reglas de
   tunel/DNS de `proxy/cloudflare.md`.
7. **Observabilidad:** crear el proyecto en GlitchTip (DSN -> `.env`), el sitio en Umami
   (website id -> `.env`), y en Uptime Kuma los monitores de `argos.mrtony.net` y
   `api.argos.mrtony.net`. Enrutar alertas de GlitchTip y Uptime Kuma a **Telegram**.
8. **Backups:** programar el cron de `backup/backup.sh` (ver `backup/README.md`).
9. **Verificar criterios de salida** (abajo).

## Checkpoints que debe confirmar/decidir Tony

- [ ] **RAM de la VM (~8 GB) — RIESGO ABIERTO (ADR-0001).** El nodo Proxmox `.90` ya esta
      sobre-comprometido (15 GB, incidente OOM del 2026-12-13). Antes de desplegar hay que
      confirmar que la VM Argos dispone de **~8 GB** o alojarla en un nodo con holgura. La
      variante LIGERA del compose (sin logflare/analytics, vector ni supavisor) reduce el
      consumo; aun asi Postgres + Kong + GoTrue + REST + Realtime + Storage + Studio +
      Functions + GlitchTip (web+worker+redis+pg) + Umami (+pg) + Next.js es pesado. Si no
      hay RAM: recortar (p. ej. GlitchTip aparte, o Studio solo bajo demanda) y anotarlo como
      nueva ADR. **No cerrar la Etapa 0 sin este dato.**
- [ ] **Backups al Synology probados** (ADR-0006): primer backup correcto en el NAS +
      restauracion probada (`docs/runbooks/restore.md`).
- [ ] **Resiliencia del NAS:** RAID0 sin redundancia + backup previo roto -> valorar copia
      fuera del NAS (nueva ADR).
- [ ] **Alertas a Telegram** desde GlitchTip y Uptime Kuma (ADR-0003/0005).
- [ ] **Observabilidad (criterio de salida):** error provocado visible en GlitchTip en < 2 min
      con la linea de codigo; panel de activacion en Umami con datos del box piloto.

## Notas de seguridad

- PostgREST expone **solo** el esquema `api` (`PGRST_DB_SCHEMAS=api`, ADR-0002/0008). Las
  tablas viven en esquemas privados con RLS; la CI lo verifica (`ci/rls-check.sql`).
- Ningun secreto en el repo. `.env` ignorado; `.env.example` solo nombres.
- `service_role` solo en Edge Functions, nunca en cliente.
- Nada de PII ni datos de salud en GlitchTip/Umami/logs (filtro `beforeSend` en el SDK;
  Umami sin cookies).
