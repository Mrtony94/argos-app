# Argos

**Ecosistema personal auto-alojado para CrossFit, Hyrox, fuerza, running y nutrición.**

Argos reúne en un solo sistema la app del atleta y el modo coach, los paneles web (box,
profesional de nutrición y fisioterapia, administración y web pública) y un backend propio
sobre **Supabase self-hosted**. Todo corre en un homelab (Proxmox) — **nada de servicios
gestionados en la nube** salvo GitHub para el código.

> **Estado actual: Etapa 0 · Cimientos.** Repo, monorepo, CI con puertas de seguridad,
> esquema de datos con RLS, design system y firewall de borde listos. Pendiente: el
> despliegue en el homelab. Ver [`docs/etapa-0-estado-cierre.md`](docs/etapa-0-estado-cierre.md).

---

## Índice

- [Qué es Argos](#qué-es-argos)
- [Arquitectura](#arquitectura)
- [Stack tecnológico](#stack-tecnológico)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Desarrollo local](#desarrollo-local)
- [Integración continua (CI)](#integración-continua-ci)
- [Despliegue auto-alojado](#despliegue-auto-alojado)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Modelo de trabajo](#modelo-de-trabajo)
- [Decisiones de arquitectura (ADR)](#decisiones-de-arquitectura-adr)
- [Mapa de documentación](#mapa-de-documentación)

---

## Qué es Argos

Cinco bloques que se llaman entre sí (detalle en [`docs/architecture/overview.md`](docs/architecture/overview.md)):

| # | Bloque | Tecnología | Papel |
|---|--------|-----------|-------|
| 1 | **App móvil** | Expo / React Native (New Architecture), Expo Router, TanStack Query, Zustand, expo-sqlite | App del socio y modo coach. Cola offline con idempotencia. |
| 2 | **Web** | Next.js 15 (App Router, RSC), `@supabase/ssr`, Tailwind, next-intl | Web pública, panel del box, panel profesional (Nutri/Fisio) y administración. |
| 3 | **Supabase self-hosted** | Postgres 15 + PostGIS + pg_cron + Vault, GoTrue, PostgREST, Realtime, Storage, Kong, Edge Functions (Deno) | Único backend: datos, auth, tiempo real, ficheros. |
| 4 | **Funciones** | RPC de Postgres (`security definer`) + Edge Functions (Deno) | Lógica de servidor. RPC para concurrencia/multi-fila; Edge Functions solo para terceros y webhooks. |
| 5 | **Servicios externos** | Stripe, App Store / Google Play, Strava, Apple Salud / Health Connect / Garmin, APNs/FCM, Telegram, GitHub | Siempre vía Edge Functions o webhooks, nunca desde el cliente con secretos. |

La especificación completa está en [`docs/spec/especificacion-tecnica.md`](docs/spec/especificacion-tecnica.md).
Las **ADR** (`docs/decisions/`) prevalecen sobre el spec.

## Arquitectura

**Regla única de acceso a datos:** nadie toca las tablas directamente. La app y la web usan
`supabase-js` contra el **único esquema expuesto por PostgREST: `api`** (vistas + RPC
`security definer`). Los datos viven en esquemas privados (`app`, `health`, `billing`,
`community`, `private`) que PostgREST no publica. **Todas las tablas tienen RLS activado**
(defensa en profundidad; lo verifica la CI). Detalle en
[`ADR-0002`](docs/decisions/ADR-0002-esquemas-privados-api.md) y
[`ADR-0008`](docs/decisions/ADR-0008-modelo-acceso-datos.md).

- **Multi-box:** todo dato de box lleva `box_id`; el rol se cachea en el JWT con un *custom
  access token hook* de GoTrue (claim `box_roles`). Un socio solo ve lo suyo y lo de su box;
  un profesional solo ve a los pacientes de su centro que atiende, con consentimiento vigente.
- **RPC vs Edge Functions:** la lógica con riesgo de carrera (reservar, lista de espera,
  publicar WOD, cerrar tanda) vive **dentro de Postgres** como RPC transaccional; las Edge
  Functions quedan para terceros y webhooks.
- **Idempotencia:** toda escritura del móvil lleva `client_op_id` (uuid) con índice único,
  de modo que un reintento offline no duplica.

Diagramas de contexto y de despliegue (Mermaid) en [`docs/architecture/overview.md`](docs/architecture/overview.md).

## Stack tecnológico

- **Monorepo:** pnpm `9.15.0` + Turborepo, Node 22, TypeScript 5 `strict`.
- **Web:** Next.js 15 (`output: standalone`), React 19.
- **Móvil:** Expo SDK 52, React Native 0.76 (New Architecture).
- **Backend:** Supabase self-hosted en Docker (Postgres 15, GoTrue, PostgREST, Realtime,
  Storage, Kong, Edge Functions Deno), `pgsodium` (cifrado), `pg_cron`, PostGIS, Vault.
- **Observabilidad:** GlitchTip (errores), Umami (producto, sin cookies), Uptime Kuma
  (disponibilidad) — desde el primer día ([`ADR-0003`](docs/decisions/ADR-0003-observabilidad-ligera.md)).
- **Design system:** `@argos/ui` (tokens, tema claro/oscuro, componentes multiplataforma,
  accesibilidad AA), catálogo en Storybook.

## Estructura del repositorio

```
apps/
  web/        @argos/web   — Next.js 15 (web pública, paneles, admin)
  mobile/     @argos/mobile — Expo (app socio + modo coach)
packages/
  core/       @argos/core   — reglas de negocio puras + esquemas Zod (sin UI, sin BD)
  ui/         @argos/ui     — design system multiplataforma (DOM + React Native)
  i18n/       @argos/i18n   — textos en 5 idiomas, formatos y unidades
  config/     @argos/config — tsconfig base, ESLint y Prettier compartidos
  db/         @argos/db     — tipos generados y utilidades de BD
infra/
  compose/    docker-compose del stack Supabase self-hosted + GlitchTip + Umami
  ci/         puertas de CI (p. ej. rls-check.sql)
  kong/ proxy/ web/ backup/  gateway, proxy reverso, Dockerfile de la web, copias al NAS
supabase/
  migrations/ esquema (roles, esquemas privados + api, RLS, hook de acceso, cifrado, auditoría)
  functions/  Edge Functions (Deno) — healthz y, más adelante, terceros/webhooks
  tests/      pgTAP (db/ por rol + security/ matriz de permisos)
docs/
  spec/ architecture/ decisions/ security/ design/ runbooks/ requests/ agents/
```

## Desarrollo local

Requisitos: **Node 22** y **pnpm 9.15.0** (`corepack enable` o `npm i -g pnpm@9.15.0`).

```bash
pnpm install                 # instala el workspace
pnpm dev                     # turbo: arranca lo que aplique
pnpm lint                    # ESLint (incluye límites de dependencia)
pnpm typecheck               # tsc --noEmit en todos los paquetes
pnpm test                    # Vitest
pnpm build                   # build de todos los paquetes/apps
pnpm --filter @argos/ui build-storybook   # catálogo del design system
```

Reglas de dependencia (las fuerza ESLint): `core` no importa `ui`/apps/`supabase-js`; `ui`
no importa apps; las apps no se importan entre sí; nadie importa tablas privadas. Ver
[`docs/architecture/monorepo.md`](docs/architecture/monorepo.md).

**Secretos:** nunca en el repo. `.env.example` contiene solo **nombres** de variable; los
valores reales viven en el entorno de los contenedores y, los secretos de datos, en **Vault**.

## Integración continua (CI)

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) en cada PR y en `main`:

- **Puerta de secretos** — `gitleaks` falla si hay claves en el código o el repo.
- **Calidad** — `lint`, `typecheck`, `test` (Vitest), `build` y `build-storybook` del catálogo.
- **Puerta de base de datos** — aplica las migraciones sobre `supabase/postgres`, comprueba
  que **ninguna tabla privada queda sin RLS** (`infra/ci/rls-check.sql`) y corre los tests
  **pgTAP** (seguridad + datos).

## Despliegue auto-alojado

100 % en el homelab, **sin nube** salvo GitHub ([`ADR-0001`](docs/decisions/ADR-0001-despliegue-autoalojado.md)):

- **VM en Proxmox** con Docker Compose: web Next.js (`standalone`) + stack Supabase +
  GlitchTip + Umami, tras un proxy reverso.
- **Cloudflare** delante (DNS + túnel) en `argos.mrtony.net` (web) y `api.argos.mrtony.net`
  (Kong). Firewall de borde **geo-España** ([`runbook`](docs/runbooks/cloudflare-firewall-geo-es.md)).
- **Backups cifrados** al Synology NAS ([`ADR-0006`](docs/decisions/ADR-0006-backups-synology.md),
  [`runbook de restauración`](docs/runbooks/restore.md)).
- **Alertas** por Telegram ([`ADR-0005`](docs/decisions/ADR-0005-alertas-telegram.md)).
- **APK** con build local ([`ADR-0007`](docs/decisions/ADR-0007-codigo-github-apk-local.md)).

## Seguridad y privacidad

Reglas no negociables:

- Solo el esquema `api` se expone; **RLS en todas las tablas**; nadie lee la BD directamente.
- **Ninguna clave secreta** en la app, la web ni el repositorio.
- Un socio solo ve lo suyo; un profesional solo ve a los pacientes de su centro que atiende.
- **Ningún dato personal ni de salud** en logs ni en la telemetría (GlitchTip, Umami).
- Texto libre de salud **cifrado** (`pgsodium`); auditoría *append-only*.
- Historia clínica: **5 años** desde el alta (parametrizable por CCAA) y después se borra.
- 2FA (TOTP) obligatorio para `owner`, `coach`, `staff` y `admin`; captcha con Cloudflare
  Turnstile ([`ADR-0009`](docs/decisions/ADR-0009-decisiones-seguridad-etapa0.md)).
- **Argos no tiene IA dentro:** reconocimiento en el dispositivo y reglas fijas; los asistentes
  de IA entran solo por el servidor MCP, con permisos del usuario.

Modelo de amenazas, matriz de permisos y privacidad en [`docs/security/`](docs/security/).
Runbooks de [rotación de claves](docs/runbooks/rotate-keys.md) y
[respuesta a incidencias](docs/runbooks/incident-response.md).

## Modelo de trabajo

El desarrollo se orquesta con un **director técnico** y **subagentes** especializados (uno por
área, cada uno escribe solo en sus carpetas). Reglas ([`CLAUDE.md`](CLAUDE.md)):

- **El contrato va primero:** ninguna épica se implementa sin su `docs/contracts/<epica>.md` aprobado.
- **Una tarea, un agente, una carpeta.** Peticiones entre áreas en [`docs/requests/`](docs/requests/).
- **Todo cambio de alcance, stack o regla se para** y se anota como ADR (lo decide Antonio).
- Ninguna etapa se cierra sin su criterio de salida, el visto bueno de `qa` y su puerta de
  seguridad (`security-privacy` y `pentest` tienen veto).

El desarrollo va por **7 etapas**; ninguna empieza hasta que la anterior cumple su criterio de
salida. Etapa actual: **0 · Cimientos**.

## Decisiones de arquitectura (ADR)

Índice en [`docs/decisions/README.md`](docs/decisions/README.md).

| ADR | Decisión |
|-----|----------|
| [0001](docs/decisions/ADR-0001-despliegue-autoalojado.md) | Despliegue 100 % auto-alojado en el homelab |
| [0002](docs/decisions/ADR-0002-esquemas-privados-api.md) | Esquemas privados + solo `api` expuesto |
| [0003](docs/decisions/ADR-0003-observabilidad-ligera.md) | Observabilidad ligera (GlitchTip + Umami + Uptime Kuma) |
| [0004](docs/decisions/ADR-0004-dominio-provisional.md) | Dominio provisional (`argos.mrtony.net`) |
| [0005](docs/decisions/ADR-0005-alertas-telegram.md) | Alertas por Telegram |
| [0006](docs/decisions/ADR-0006-backups-synology.md) | Copias de seguridad en el Synology NAS |
| [0007](docs/decisions/ADR-0007-codigo-github-apk-local.md) | Código en GitHub + APK con build local |
| [0008](docs/decisions/ADR-0008-modelo-acceso-datos.md) | Modelo de acceso a datos (vistas/RPC, RLS, multi-box) |
| [0009](docs/decisions/ADR-0009-decisiones-seguridad-etapa0.md) | Decisiones de seguridad de la Etapa 0 |

## Mapa de documentación

- **Especificación:** [`docs/spec/especificacion-tecnica.md`](docs/spec/especificacion-tecnica.md)
- **Arquitectura:** [`docs/architecture/`](docs/architecture/) (visión general, monorepo)
- **Decisiones:** [`docs/decisions/`](docs/decisions/)
- **Seguridad:** [`docs/security/`](docs/security/) (modelo de amenazas, permisos, privacidad, legal)
- **Diseño:** [`docs/design/LEEME.md`](docs/design/LEEME.md) (capturas y fuentes de cada pantalla)
- **Runbooks:** [`docs/runbooks/`](docs/runbooks/) (restauración, rotación de claves, incidencias, firewall)
- **Peticiones entre agentes:** [`docs/requests/`](docs/requests/)
- **Roles de los agentes:** [`docs/agents/`](docs/agents/)
- **Cierre de la Etapa 0:** [`docs/etapa-0-estado-cierre.md`](docs/etapa-0-estado-cierre.md)

---

_Proyecto personal y privado. Nombres, precios y cifras en la documentación y el diseño son
datos de ejemplo._
