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

# Petición de `security-privacy` (Etapa 0 · Cimientos)

De: `security-privacy`. Fecha: 2026-12-18.
Fuente: `docs/security/hardening.md`, `docs/security/threat-model.md`,
`docs/security/privacy.md`.

## 1. CI: ejecutar mis tests de seguridad (importante)
El paso pgTAP de `.github/workflows/ci.yml` recorre **`supabase/tests/*.sql`**, que **no**
incluye `supabase/tests/security/`. Amplía el glob a **`supabase/tests/**/*.sql`** (o añade
`supabase/tests/security/*.sql`) para que se ejecuten. Mis tests son **tolerantes** (se omiten
con `\gset`/`\if` si aún no hay tablas), así que no romperán la CI mientras tanto.

## 2. Puertas de CI (ampliar las existentes)
- **Secretos:** `gitleaks` en repo y pre-commit (ya previsto) + **escaneo del paquete
  compilado** de web y app buscando patrones de clave secreta (`service_role`, `JWT_SECRET`,
  secretos de webhook) → el build falla si aparecen.
- **Revisión de dependencias semanal:** Dependabot/Renovate + analizador de paquetes
  maliciosos (Socket o similar) + CodeQL por PR.
- **OWASP ZAP** sobre la web en staging (puerta Etapa 1): hallazgos altos bloquean.

## 3. Cabeceras de seguridad (web / proxy)
CSP estricta (orígenes: `self`, `api.argos.mrtony.net`, GlitchTip, Umami), HSTS,
`frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`;
cookies de sesión `HttpOnly`/`Secure`/`SameSite`; publicar `security.txt`.

## 4. Límites de peticiones y 2FA (GoTrue/Kong)
- Rate limit en login/registro/recuperación (por IP y por cuenta) y en Edge Functions/webhooks.
- 2FA (TOTP) **obligatorio** en GoTrue para `owner`, `coach`, `staff` y `admin`; reautenticación
  (AAL2) en acciones sensibles.
- Captcha en login/registro/recuperación — **ver duda abierta** sobre Cloudflare Turnstile vs.
  alternativa auto-alojable (`threat-model.md` §7); necesito decisión del director.

## 5. Secretos y runbooks
- `.env.example` solo con nombres (ya previsto); `service_role`/`JWT_SECRET` nunca con prefijo
  `NEXT_PUBLIC_`/`EXPO_PUBLIC_`.
- Crear `docs/runbooks/rotate-keys.md` (rotación < 30 min, ensayo por etapa) y un runbook de
  **incidencias** (flags de apagado, notificación AEPD < 72 h). *(Las escribes tú; yo aporto
  el contenido de seguridad si lo necesitas, pero `docs/runbooks/` no es mi carpeta.)*
- Copias de seguridad **cifradas** al NAS y restauración probada (ya en tus checkpoints):
  confirma el cifrado del dump (requisito del contrato de encargado).

## 6. Alertas de seguridad a Telegram (ADR-0005)
Enrutar a Telegram los eventos del spec §8: picos de login fallido, 401/403, rechazos de RLS,
exportaciones, accesos a salud y cambios de rol.

## 7. Telemetría sin PII
GlitchTip con `beforeSend` que elimina cuerpos, cabeceras sensibles y campos personales/
clínicos; Umami sin cookies ni identificadores personales. Lo verificaré en revisión de PR.

---

# Petición de `db-backend` (Etapa 0 · Cimientos)

De: `db-backend`. Fecha: 2026-12-18.
Contexto: he creado el esquema base en `supabase/migrations/` (roles, esquemas privados +
`api`, RLS, hook de acceso, cifrado de salud, auditoría, cron de privacidad) y tests pgTAP.

## 1. Glob de pgTAP en CI (confirmación)
Confirmo la petición de `security-privacy`: amplía el paso pgTAP de `.github/workflows/ci.yml`
de `supabase/tests/*.sql` a **`supabase/tests/**/*.sql`** para que se ejecuten tanto
`supabase/tests/security/*` como `supabase/tests/db/*` (mis tests a nivel de datos).

## 2. Imagen de la base en el job `db-tests` (importante)
Hoy el job usa `postgres:15`, que **no** trae `pgtap` ni las extensiones de Supabase
(`pgsodium`, `pg_cron`, `postgis`). Consecuencias:
- **Mis migraciones ya aplican sobre `postgres:15`**: he puesto guardas (las extensiones, el
  cron y la clave pgsodium solo se crean si están disponibles; si no, se omiten con `notice`).
  El paso "Aplicar migraciones" y la "Puerta RLS" deben seguir **verdes** sin cambios.
- **Pero los tests pgTAP no pueden correr** en `postgres:15`: el `create extension pgtap`
  falla. Para activar la puerta pgTAP real necesito que `db-tests` use una imagen con pgTAP
  (p. ej. una imagen `supabase/postgres` o una `postgres:15` con `pgtap` instalado). Si usas
  `supabase/postgres`, además se ejercita el cifrado de salud y el cron (mejor cobertura).
- Si por ahora prefieres no cambiar la imagen, deja los tests pgTAP como **spec ejecutable**
  (son tolerantes: se omiten si falta pgTAP/esquema). Dímelo y lo documento así.

## 3. GoTrue — variables del hook de acceso (ADR-0008)
El hook está en `private.custom_access_token_hook(event jsonb)`. Añade al servicio `auth`
del compose y a `.env.example` (solo nombres):
```
GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_ENABLED=true
GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_URI=pg-functions://postgres/private/custom_access_token_hook
```
No necesita secretos nuevos. El claim inyectado es `box_roles` (ver `packages/db/README.md`).

## 4. Confirmación de nombres de esquema
Uso exactamente los esquemas que vigila `infra/ci/rls-check.sql`: `app, health, billing,
community, private` (+ `api`). No hay esquemas privados con otro nombre.

## 5. Paquete `@argos/db` (scaffolding + lockfile)
He dejado `packages/db/` como **documentación** (sin `package.json`) para **no romper
`pnpm install --frozen-lockfile`** del job `quality`. Cuando quieras, scaffoldea el paquete
`@argos/db` (con su `package.json`, `tsconfig`, y una tarea `db:test` que aplique migraciones
+ corra pgTAP) y **actualiza `pnpm-lock.yaml`**; entonces moveré ahí los tipos generados y el
wiring de `db:test`. No lo hago yo porque el lockfile y `pnpm-workspace.yaml` están fuera de
mis carpetas.

## 6. Edge Functions
He dejado `supabase/functions/healthz/index.ts` (sonda sin BD ni secretos) como estructura
mínima para el servicio `functions`. Las funciones de terceros/webhooks son Etapa 1.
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

---

# Hallazgos del PRIMER despliegue real (director · homelab CT108 · 2026-12-18)

He desplegado el núcleo de Supabase en el nodo .90 (CT108 `argos`, LXC+Docker, IP 192.168.0.150,
perfil recortado: GlitchTip/Umami diferidos). Funciona y está verificado, pero el compose/kong
**no bootstrapean solos** un `supabase/postgres` nuevo: tuve que aplicar a mano 3 arreglos. Para
que el despliegue sea **reproducible**, conviene scriptarlos (p. ej. `infra/compose/bootstrap.sh`
idempotente que corra tras `up -d db`) o integrarlos en el compose:

1. **Contraseñas de roles de servicio.** `supabase/postgres` crea `supabase_auth_admin`,
   `authenticator`, `supabase_storage_admin` pero **no** les fija la contraseña = `POSTGRES_PASSWORD`
   (solo `supabase_admin`). Resultado: auth/rest/storage caen con *password authentication failed*.
   Fix: tras el init, `ALTER ROLE <rol> WITH PASSWORD :pw` para esos tres (+ `supabase_admin`).
2. **Propiedad de funciones del esquema `auth`.** La imagen pre-crea `auth.uid()/jwt()/role()`
   con otro propietario; GoTrue (como `supabase_auth_admin`) no puede `create or replace` →
   *must be owner of function uid*. Fix: reasignar la propiedad de las funciones de `auth` a
   `supabase_auth_admin` antes de arrancar GoTrue.
3. **`infra/kong/kong.yml` no sustituye `${ANON_KEY}`/`${SERVICE_ROLE_KEY}`.** Kong 2.8.1 no
   expande esos placeholders, y además el contenedor recibe `SUPABASE_ANON_KEY` (nombre distinto).
   Resultado: Kong registra el literal y toda petición da *Invalid authentication credentials*.
   Fix: renderizar `kong.yml` con las claves reales al desplegar (envsubst/sed), **manteniéndolo
   644** (el usuario `kong` del contenedor no es root y no puede leer un 600). Alternativa:
   pasar a sintaxis Kong `${{VAR}}` con nombres de env que coincidan.

Extras menores:
- GoTrue avisa *DEPRECATION NOTICE* por `GOTRUE_JWT_DEFAULT_GROUP_NAME` y
  `GOTRUE_JWT_ADMIN_GROUP_NAME` (no soportadas) — quitar del compose cuando puedas.
- Sugerencia: poner `profiles: [observabilidad]` a `glitchtip-*`/`umami-*` para que el arranque
  normal los excluya y se activen con `--profile observabilidad` cuando haya RAM.
- Falta por cablear (no bloquean el núcleo): build de la imagen `web` (pesada, diferida),
  DNS/túnel Cloudflare + proxy hacia Kong, y backups cifrados al NAS + ensayo de restauración.

Detalle operativo completo en `docs/runbooks/deploy-homelab.md`.

## Hallazgos del ensayo de backup/restauración (2026-12-18)

El ciclo de `infra/backup/backup.sh` + `docs/runbooks/restore.md` se ha probado de verdad en
CT108 (dump cifrado con age + restauración en BD limpia + puerta RLS OK). Dos cosas a corregir:

1. **Finales de línea CRLF en los `.sh` desplegados.** La copia del repo en el contenedor llegó
   con CRLF (working-tree Windows vía tar), y `backup.sh` falló en `set -o pipefail` (`\r` invalida
   la opción). Fix: el bootstrap/deploy debe normalizar a LF (`sed -i 's/\r$//'` o `.gitattributes`
   con `*.sh text eol=lf`). Afecta a cualquier script que se despliegue así.
2. **Fijar `postgresql-client-15` para backup/restore.** Se usó el cliente pg17 (el que trae
   Debian 13) contra un servidor pg15; funciona, pero el dump incluye `SET transaction_timeout`
   que pg15 no conoce y da avisos. Mejor instalar `postgresql-client-15` en el entorno de backup.

No bloquean: el backup cifrado y la restauración funcionan. La clave **pública** age está en el
`.env` del CT (`BACKUP_ENCRYPTION_KEY`); la **privada** se custodia fuera del homelab.

## Transporte de backup al NAS resuelto (2026-12-18) — formalizar en repo

El NAS (Synology DSM 7.4) **bloquea rsync y sftp/scp por SSH** (el `ssh` con comandos de shell
sí funciona; `rsync --server` y el subsistema sftp dan *Permission denied / subsystem failed*).
Por eso `infra/backup/backup.sh` (rama rsync) **no sirve contra este NAS**. Solución operativa en
CT108, **pendiente de llevar al repo**:

- Nuevo wrapper `infra/backup/run-backup.sh`: ejecuta `backup.sh` con `BACKUP_NAS_DEST` **local**
  (`/opt/argos/backups`) y luego sube el último stamp al NAS por **`cat`-sobre-ssh**
  (`ssh … "cat > dest/fichero" < local`), crea el dir remoto y aplica retención en el NAS.
- Clave SSH dedicada `/root/.ssh/argos_nas` en CT108, autorizada en el NAS (`Tony@192.168.0.20:33`)
  **restringida con `from="192.168.0.150"`**; destino `/volume1/docker/argos-backups` (chmod 700).
- Cron: `/etc/cron.d/argos-backup` → `30 3 * * *` ejecuta `run-backup.sh` a `/var/log/argos-backup.log`.
- Ciclo completo (backup→NAS→descarga→descifrado→restauración→puerta RLS) **probado OK**.

Sugerencias para el repo: documentar la limitación de DSM en `infra/backup/README.md`; añadir
`run-backup.sh` versionado; opcional, soportar en `backup.sh` un transporte `cat`-ssh o activar
el servicio rsync del NAS si se prefiere rsync. Nota: la clave **privada** age NO vive en el CT
(se custodia en la máquina de Antonio); solo se devuelve para restaurar y se borra después.

## Copia off-site de backups por nodo remoto Tailscale (ADR-0011, 2026-12-18)

Antonio decidió (ADR-0011) añadir una copia off-site a un **nodo remoto unido a la tailnet**
(opción auto-alojada; se descartó la nube). **Bloqueado por hardware**: hace falta un equipo
(Raspberry Pi + disco o mini-NAS) colocado en otra ubicación física y unido a Tailscale.

Cuando exista el equipo:
- Ampliar `infra/backup/run-backup.sh` con un **2.º destino** (IP Tailscale del nodo remoto),
  mismo transporte `cat`-sobre-ssh (o rsync si ese nodo lo permite), con su propia retención.
- ACL de Tailscale mínima: solo el host/puerto que use el backup.
- **Probar la restauración desde el off-site** y registrarla en `docs/runbooks/restore.md`.

Hasta entonces el backup sigue siendo solo al NAS (destino único, RAID0).

## Escaneo del paquete compilado + HSTS (de security-privacy, 2026-12-18)

Implementar `docs/security/csp-y-escaneo-paquete.md` §2: nuevo job **`package-scan-web`** (gitleaks
en modo filesystem sobre `apps/web/.next/` tras el build, **bloqueante**), fichero
`.gitleaks.package.toml` con denylist (service_role, JWT_SECRET, Turnstile secret, PEM, webhook
secrets, tokens) y **allowlist** (anon key de Supabase y Turnstile site key, públicas por diseño),
paso de escaneo del **APK** en el flujo de build local (ADR-0007, aborta si hay secretos), y
confirmar `includeSubDomains`/`preload` del HSTS antes de activarlos.
