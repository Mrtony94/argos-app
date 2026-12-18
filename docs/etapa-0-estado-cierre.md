# Etapa 0 · Cimientos — estado de cierre

> Documento de orquestación (director técnico). **Actualizado: 2026-12-18 (tras el despliegue real).**
> Mapea el **criterio de salida** y la **puerta de seguridad** de la Etapa 0 (ver
> `docs/spec/especificacion-tecnica.md`) contra el estado real, traducido al despliegue
> **100 % auto-alojado** (ADR-0001..0011).
> Equivalencias: Sentry→**GlitchTip**, PostHog→**Umami**, Better Stack→**Uptime Kuma**,
> Vercel/EAS→**Proxmox + APK local**.

## 1. Criterio de salida de la etapa

| Criterio (spec) | Traducción auto-alojada | Estado |
| --- | --- | --- |
| Un error provocado llega a Sentry con su línea | Error provocado visible en **GlitchTip** < 2 min | ⛔ **Diferido por RAM** (ADR-0010) |
| Cada PR tiene su vista previa | *(Concepto Vercel)* staging + Storybook | 🟡 **Decisión pendiente** (§4.d) |
| Panel de activación en Umami | Umami recibiendo eventos de producto | ⛔ **Diferido por RAM** (ADR-0010) |

> Los dos criterios de observabilidad siguen bloqueados: GlitchTip/Umami (~1,8 GB) no caben en el
> nodo con la RAM actual. El desbloqueo es **ampliar la RAM del nodo `.90`** (ADR-0010 §4).
> Disponibilidad sí cubierta por **Uptime Kuma**; alertas por Telegram según ADR-0005.

## 2. Puerta de seguridad de la etapa (veto de `security-privacy` y `pentest`)

| Requisito | Estado |
| --- | --- |
| Esquemas privados y solo `api` expuesto (`PGRST_DB_SCHEMAS=api`) | ✅ Hecho y **verificado en el deploy real** (migraciones, Kong) |
| CI bloquea tablas sin RLS | ✅ Hecho (`infra/ci/rls-check.sql`); **puerta RLS pasa también sobre la BD restaurada** |
| CI bloquea secretos en código/paquete | ✅ gitleaks verde · 🟡 falta escaneo del **paquete compilado** (web/app) |
| Doble factor en todas las cuentas de proveedores | 🟡 **Tarea de Antonio** (GitHub, Cloudflare, Proxmox, NAS…) |
| Análisis de amenazas aprobado | ✅ Hecho (ADR-0009) |
| Visto bueno formal de `security-privacy` + `pentest` | ⛔ Pendiente (`pentest` ataca **staging**, que aún no existe) |

## 3. Lo que YA está cerrado

- **Repo + monorepo** (pnpm 9 + Turbo, Node 22, TS strict), 5 PRs de Etapa 0 fusionados en `main`.
- **CI verde en `main`**: `secrets-scan` (gitleaks) + `quality` (lint/typecheck/test/build) +
  `db-tests` (migraciones + **puerta RLS** real + **pgTAP** real sobre `supabase/postgres`).
- **Esquema de datos** (ADR-0008): esquemas privados + `api`, RLS en todas las tablas, hook GoTrue
  (`box_roles` en JWT), cifrado de salud (pgsodium), auditoría append-only, cron de privacidad.
- **Design system** `@argos/ui` (tokens, tema, componentes, 40 tests incl. contraste AA), montado
  en web (`/_catalog`) y móvil; Storybook en CI.
- **Firewall perimetral geo-ES** (Cloudflare) activo.
- **🆕 Núcleo Supabase DESPLEGADO y verificado** (2026-12-18, **ADR-0010**): CT108 LXC+Docker en el
  nodo `.90`, IP `192.168.0.150`. db/kong/auth/rest/realtime/storage/imgproxy/meta en marcha;
  migraciones aplicadas, esquema `api` (5 vistas), RLS, hook y cron OK; API servida por Kong.
- **🆕 API expuesta**: `api.argos.mrtony.net` → túnel Cloudflare directo a Kong; WAF geo-ES la cubre,
  sin Cloudflare Access. (`docs/runbooks/deploy-homelab.md`.)
- **🆕 Backups cifrados al NAS operativos + ensayo de restauración COMPLETO OK** (**ADR-0006**):
  `age` + wrapper `run-backup.sh` por `cat`-sobre-ssh (DSM bloquea rsync/sftp), cron nocturno,
  retención; restore probado de extremo a extremo (puerta RLS incluida). (`docs/runbooks/restore.md`.)
- **🆕 ADR nuevas:** **ADR-0010** (LXC recortado + observabilidad diferida, revisa 0001) y
  **ADR-0011** (copia off-site por nodo remoto Tailscale, revisa 0006).

## 4. Lo que falta — y quién lo decide/hace

### a) Observabilidad de errores (GlitchTip + Umami) — **bloqueante del criterio de salida**
No desplegados por RAM (ADR-0010). Mantienen ⛔ 2 de los 3 criterios de salida. **Desbloqueo:
ampliar la RAM del nodo `.90`** y luego levantarlos con un perfil de compose (`--profile
observabilidad`) + enrutar alertas a Telegram. **Decisión/acción de Antonio** (hardware).

### b) `web` desplegada (`argos.mrtony.net`) — diferida
Build de Next.js pesado (ADR-0010); pendiente de construir la imagen y exponerla por el túnel.
Hoy no hay front servido. (Trabajo de `devops`/`web` cuando haya holgura de RAM/decisión.)

### c) Edge Functions
Falta el entrypoint `supabase/functions/main/` (anotado a `db-backend`); `functions` quedó parado.

### d) "Vista previa por PR" — **decisión de Antonio**
No existe en auto-alojado. Propuesta: sustituirlo por **staging** (`staging.argos.mrtony.net`)
desde `main` + revisión visual con **Storybook**. Si vale, se anota como matiz en ADR. *(Además,
`pentest` necesita un staging que atacar para dar su visto bueno de la puerta de seguridad.)*

### e) Backups off-site (3-2-1) — **bloqueado por hardware** (ADR-0011)
Decidido: nodo remoto por Tailscale. Falta el equipo (ver `docs/runbooks/offsite-node-setup.md`).
Hoy el backup es solo al NAS (RAID0, punto único de fallo).

### f) Cierres "limpios" menores
- Escaneo de secretos del **paquete compilado** + **CSP/cabeceras** — `devops` + `security-privacy`.
- Formalizar en repo el **wrapper de backup + cron** y arreglos del 1er deploy (CRLF→LF en `.sh`,
  `postgresql-client-15`, bootstrap de roles/`kong.yml`, bug cron migración 0007) — `devops`/`db-backend`
  (todo anotado en `docs/requests/`).

### g) 2FA en cuentas de proveedores — **tarea de Antonio**
GitHub, Cloudflare, Proxmox, Synology y demás (parte de la puerta de seguridad).

## 5. Resumen para decidir (Antonio)

**Lo esencial para cerrar la Etapa 0 gira en torno a una cosa: la RAM del nodo.**

1. **Ampliar RAM del nodo `.90`** → desbloquea GlitchTip + Umami (2 de los 3 criterios de salida) y
   permite construir/exponer `web`. Es el mayor desbloqueador. *(Decisión/compra de Antonio.)*
2. **Preview por PR → staging + Storybook** (vía ADR). Hace falta también para que `pentest` pueda
   dar su visto bueno.
3. **Hardware del nodo off-site** (ADR-0011) para cumplir 3-2-1.
4. **2FA** en todas las cuentas de proveedores.

Mientras tanto, lo desplegado (núcleo + API + backups) está sano y verificado; los agentes pueden
ir cerrando §4.f sin tocar infra.
