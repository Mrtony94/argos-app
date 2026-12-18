# Etapa 0 · Cimientos — estado de cierre

> Documento de orquestación (director técnico). Fecha: 2026-12-18.
> Mapea el **criterio de salida** y la **puerta de seguridad** de la Etapa 0 (ver
> `docs/spec/especificacion-tecnica.md` §«Plan de desarrollo por etapas» y «Seguridad frente a
> ataques») contra el estado real, traducido al despliegue **100 % auto-alojado** (ADR-0001..0009).
> Equivalencias: Sentry→**GlitchTip**, PostHog→**Umami**, Better Stack→**Uptime Kuma**,
> Vercel/EAS→**Proxmox + APK local**.

## 1. Criterio de salida de la etapa

| Criterio (spec) | Traducción auto-alojada | Estado |
| --- | --- | --- |
| Un error provocado llega a Sentry con su línea | Error provocado visible en **GlitchTip** < 2 min con su línea | ⛔ **Bloqueado por despliegue** |
| Cada PR tiene su vista previa | *(Concepto Vercel)* No hay preview por PR en auto-alojado | 🟡 **Decisión pendiente** (ver §4.d) |
| Panel de activación en Umami | Umami recibiendo eventos de producto | ⛔ **Bloqueado por despliegue** |

## 2. Puerta de seguridad de la etapa (veto de `security-privacy` y `pentest`)

| Requisito | Estado |
| --- | --- |
| Esquemas privados y solo `api` expuesto (`PGRST_DB_SCHEMAS=api`) | ✅ Hecho (migraciones db-backend) |
| CI bloquea tablas sin RLS | ✅ Hecho (`infra/ci/rls-check.sql`, puerta verde) |
| CI bloquea secretos en código/paquete | ✅ gitleaks en verde · 🟡 falta escaneo del **paquete compilado** (web/app) |
| Doble factor en todas las cuentas de proveedores | 🟡 **Tarea de Antonio** (GitHub, Cloudflare, Proxmox, NAS…) |
| Análisis de amenazas aprobado | ✅ Hecho (ADR-0009) |

## 3. Lo que YA está cerrado

- **Repo + monorepo** (pnpm 9 + Turbo, Node 22, TS strict), 5 PRs de Etapa 0 fusionados en `main`.
- **CI verde en `main`** (commit `623765b`): `secrets-scan` (gitleaks) + `quality`
  (lint/typecheck/test/build) + `db-tests` (aplica migraciones, **puerta RLS** real y **pgTAP**
  real sobre `supabase/postgres`).
- **Esquema de datos** (ADR-0008): esquemas privados + `api`, RLS en todas las tablas, hook de
  acceso GoTrue (`box_roles` en JWT), cifrado de salud (pgsodium), auditoría append-only, cron de
  privacidad. pgTAP de seguridad y por rol ejecutándose (03/06 se omiten hasta tener tablas de Etapa 1).
- **Design system** `@argos/ui`: tokens, tema, componentes, 40 tests (incl. contraste AA) en verde.
- **Compose self-hosted** definido (`infra/compose/`): Supabase + GlitchTip + Umami; hook GoTrue cableado.
- **`.env.example`** solo con nombres (sin valores).
- **Firewall perimetral geo-ES** (Cloudflare): regla WAF de Argos creada y activa
  (`docs/runbooks/cloudflare-firewall-geo-es.md`).

## 4. Lo que falta — y quién lo decide/hace

### a) Despliegue en el homelab (Proxmox) — **bloqueante del criterio de salida**
Nada está desplegado. Levantar el stack (Supabase self-hosted, web Next.js, GlitchTip, Umami) en
una VM de Proxmox, detrás del proxy y de Cloudflare, en `argos.mrtony.net` / `api.argos.mrtony.net`.
Necesito de Antonio (por fichero fuera del repo, nunca por chat):
- **Token de API de Proxmox** (`webpanel`) + nodo y almacenamiento donde crear la VM.
- Dónde se generan los **secretos** reales del stack (`.env` en la VM / Vault) — no en el repo.
- Ruta del **NAS** para backups.
- **Ir/no ir** y ventana para hacerlo (es una operación de infra real).

### b) Riesgo de RAM / OOM — **decisión de Antonio (posible ADR)**
El nodo Proxmox (`.90`) tiene ~15 GB ya **sobre-comprometidos** y hubo un OOM que tumbó todo el
2026-12-13. El stack completo (Supabase + GlitchTip + Umami, cada uno con su Postgres) pesa varios
GB. ADR-0001 fijó ~8 GB para la VM, pero hay que confirmar **holgura real**. Opciones:
ampliar RAM del nodo · VM con RAM reservada · adelgazar el stack (p. ej. diferir Umami, o Postgres
compartido para GlitchTip/Umami). **Hay que decidirlo antes de desplegar**; si cambia el alcance,
se anota como ADR.

### c) Observabilidad enrutada a Telegram (ADR-0003/0005)
Alertas de GlitchTip y monitores de Uptime Kuma → Telegram. Se valida con el despliegue
(el criterio de salida es precisamente el error provocado visible en GlitchTip).

### d) "Vista previa por PR" — **decisión de Antonio**
Es un concepto de Vercel que no existe en auto-alojado. Propuesta: sustituir el criterio por
**entorno de staging** (`staging.argos.mrtony.net`) desplegado desde `main`, y revisión visual vía
**Storybook** del DS. Si te vale, lo anoto como matiz en ADR (el spec ya está subordinado a las ADR).

### e) Peticiones menores entre agentes (no bloquean la puerta, cierran la etapa "limpia")
- **Storybook en CI** (diferido): `design-system` añade devDeps en `packages/ui`, luego `devops`
  cablea `build-storybook`. Secuencial, carpetas distintas.
- **Montar `@argos/ui` en `apps/web`** (`/_catalog`, fuentes, ThemeProvider) — agente `web`.
- **Montar `@argos/ui` en `apps/mobile`** (`/_catalog`) — agente `mobile`.
- **Escaneo de secretos del paquete compilado** y **CSP/cabeceras** — `devops` + `security-privacy`.
- **Runbooks** `rotate-keys.md` e incidencias (contenido de `security-privacy`, los escribe el director).

### f) 2FA en cuentas de proveedores — **tarea de Antonio**
Activar 2FA en GitHub, Cloudflare, Proxmox, Synology y demás cuentas del stack (parte de la puerta).

## 5. Resumen para decidir (Antonio)

1. ¿Desplegamos ya en Proxmox? Si sí → token de Proxmox + nodo/almacenamiento por fichero.
2. **RAM**: ¿ampliamos nodo, reservamos, o adelgazamos el stack? (bloquea el despliegue).
3. ¿Sustituimos "preview por PR" por **staging + Storybook** (vía ADR)?
4. 2FA en todas las cuentas de proveedores (cuando puedas).

Mientras tanto, los agentes pueden ir cerrando §4.e (Storybook, montaje del DS en web/móvil) sin
tocar el despliegue.
