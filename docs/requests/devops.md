# Petición a `devops` — andamiaje de la Etapa 0 (Cimientos)

De: `architect`. Fecha: 2026-12-18.
Referencias: `docs/architecture/monorepo.md`, `docs/architecture/overview.md`,
`docs/decisions/ADR-0001..0008`.

> `architect` describe; **`devops` crea** los ficheros de configuración. Aquí va la lista
> concreta de andamiaje. No incluyo el contenido de los ficheros, solo qué deben cumplir.

## 1. Workspace y build

- `pnpm-workspace.yaml` — incluye `apps/*` y `packages/*`.
- `package.json` **raíz** — pnpm 9, Node 22 (campo `engines`), scripts `turbo` (`dev`,
  `build`, `lint`, `typecheck`, `test`), `packageManager: pnpm@9`.
- `turbo.json` — pipeline con `build`, `lint`, `typecheck`, `test`, `db:test`, caché y
  dependencias entre tareas (`^build`).
- `package.json` por paquete y app con los nombres fijados en `monorepo.md`
  (`@argos/core`, `@argos/ui`, `@argos/config`, `@argos/mobile`, `@argos/web`) y las
  dependencias internas según las reglas de dependencia (`core` puro; `ui`→`core`;
  apps→`ui`+`core`+`config`).

## 2. TypeScript y linters

- `packages/config` con: `tsconfig.base.json` (TS 5 `strict`), configs de ESLint y Prettier
  compartidas.
- `tsconfig.json` por paquete/app que extiende el base.
- **Regla de límites de dependencia** en ESLint (p. ej. `eslint-plugin-boundaries` o
  `import/no-restricted-paths`) que haga cumplir: `core` no importa `ui`/apps/`supabase-js`;
  `ui` no importa apps; apps no se importan entre sí; nadie importa tablas privadas.

## 3. Variables de entorno

- `.env.example` con **solo nombres de variable, sin valores**. Como mínimo:
  - Supabase/Postgres: `POSTGRES_PASSWORD`, `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`,
    `DASHBOARD_USERNAME`, `DASHBOARD_PASSWORD`, `SITE_URL`, `API_EXTERNAL_URL`
    (`https://api.argos.mrtony.net`), `SUPABASE_PUBLIC_URL`.
  - Web/App: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
    `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
  - Observabilidad: `GLITCHTIP_DSN` (web y app), `UMAMI_WEBSITE_ID`, `UMAMI_SRC`.
  - Alertas/backups: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, destino de backup del NAS.
  - (Los secretos de terceros —Stripe, tiendas, Strava, APNs/FCM— se añaden en sus etapas;
    reservar aquí solo los nombres si ya se conocen.)
- Documentar que los secretos reales viven en entorno de contenedor y en **Vault**, nunca en
  el repo (`.gitignore` cubre `.env*` salvo `.env.example`).

## 4. Docker self-hosted (`docker/`)

- `docker-compose` del **stack Supabase self-hosted**: Postgres 15 + PostGIS + pg_cron +
  Vault, GoTrue, PostgREST (expone **solo el esquema `api`**: `PGRST_DB_SCHEMAS=api`),
  Realtime, Storage, Kong, Studio, Edge Functions (Deno).
- Servicios de observabilidad: **GlitchTip** y **Umami** (con su Postgres). Uptime Kuma ya
  existe en el homelab; solo hay que añadir el monitor.
- `Dockerfile` de **Next.js** (`output: standalone`) y su servicio tras el proxy en
  `argos.mrtony.net`.
- Config del **proxy reverso** y notas de integración con Cloudflare (DNS + túnel).
- Que PostgREST **no** exponga esquemas privados; confirmar `search_path` y roles.

## 5. CI (`.github/workflows/`)

- Workflow de PR con: `lint`, `typecheck`, `test` (Vitest), `db:test` (pgTAP) y `build`,
  en **< 15 min**.
- **Puerta de seguridad — RLS:** fallar el build si alguna tabla de un esquema privado no
  tiene RLS activado (check SQL contra `pg_class`/`pg_policies`, o pgTAP).
- **Puerta de seguridad — secretos:** escaneo de secretos (p. ej. gitleaks) que falle si
  hay claves en el código o en el repo.
- Build con caché de Turborepo.
- Flujo de **build local de APK** documentado (`expo prebuild` + Gradle o `eas build
--local`); la publicación en tiendas queda para una etapa posterior (ADR-0007).

## 6. Checkpoints que `devops` debe confirmar

- **RAM de la VM** (~8 GB) en Proxmox o nodo con holgura (riesgo abierto de ADR-0001).
- Backups automáticos al **Synology NAS** y su restauración probada (ADR-0006).
- Alertas de GlitchTip y Uptime Kuma enrutadas a **Telegram** (ADR-0003/0005).
- Criterio de salida de observabilidad: error provocado visible en GlitchTip en < 2 min con
  la línea de código; panel de activación en Umami.

> Si algo de esta lista choca con una restricción real del homelab, páralo y anótalo como
> ADR para que lo decida Antonio (no lo resuelvas en silencio).

---

# Petición de `design-system` — Storybook y CI del catálogo (Etapa 0)

De: `design-system`. Fecha: 2026-12-18.
Afecta a: `.github/` (CI) y dependencias del workspace.

El design system (`@argos/ui`) ya trae su catálogo escrito: Storybook (web) y el componente
`Catalog` para la pantalla oculta `/_catalog` de la app. Para no cargar el arranque en
Windows **no he instalado Storybook**; dejo configuración y stories listas en
`packages/ui/.storybook/` y `packages/ui/stories/Catalog.stories.tsx`.

1. **Instalar las devDependencies de Storybook** en `packages/ui` (framework Vite):
   `storybook`, `@storybook/react-vite`, `@storybook/addon-essentials`,
   `@storybook/addon-a11y` (+ `vite` y `@vitejs/plugin-react` si faltan). Los scripts
   `storybook` y `build-storybook` ya están en `packages/ui/package.json`.
2. **CI:** añadir `pnpm --filter @argos/ui build-storybook` como verificación de que el
   catálogo compila. El resto del paquete (`lint`/`typecheck`/`test`/`build`) ya pasa en
   verde hoy (40 tests, incluido el chequeo de contraste AA).
3. Opcional: publicar `storybook-static` como artefacto.

No cambia el stack: Storybook es solo herramienta de revisión del DS.
