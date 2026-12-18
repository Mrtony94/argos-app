# Petición de `design-system` — consumir `@argos/ui` en la web (Etapa 0)

De: `design-system`. Fecha: 2026-12-18.
Referencias: `packages/ui`, `docs/design/README.md`.

El design system expone tokens, tema y componentes base multiplataforma. En web usa la
implementación **DOM** (ficheros `.tsx`). Para montarlo en `apps/web` (Next.js 15):

## 1. Fuentes y variables CSS (una vez, en el layout raíz)

- Cargar las fuentes de marca con el `href` que exporta `@argos/ui`:
  `import { googleFontsHref } from "@argos/ui"` → `<link rel="stylesheet" href={googleFontsHref}>`
  (o alojarlas en el servidor; recuerda que el despliegue es auto-alojado).
- Inyectar las variables CSS del DS una sola vez:
  `import { rootCssText } from "@argos/ui"` y volcar `rootCssText()` en un `<style>` global.
  Incluir también `skeletonKeyframesCss` (export de `@argos/ui`) para la animación de Skeleton.

## 2. Tailwind (si se usa)

- `import { argosTailwindPreset } from "@argos/ui/tailwind-preset"` y pasarlo en
  `presets: [argosTailwindPreset]`. Usa `darkMode: 'class'`: añade/quita la clase `dark`
  en `<html>` para el tema. Las utilidades `bg-surface`, `text-accent`, `rounded-2xl`, etc.
  leen las variables CSS, así que siguen el esquema sin recompilar.

## 3. Proveedor de tema

- Envolver la app en `<ThemeProvider scheme reducedMotion>`:
  - `scheme`: deriva de `prefers-color-scheme` + preferencia guardada del usuario, y mantén
    la clase `.dark` del `<html>` sincronizada.
  - `reducedMotion`: `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.

## 4. Empaquetado

- `transpilePackages: ['@argos/ui', '@argos/core']` en `next.config`.
- **No hace falta `react-native-web`**: los componentes web son DOM puro (la estrategia
  multiplataforma son ficheros `.tsx`/`.native.tsx`; webpack resuelve `.tsx`).

## 5. Catálogo

- Montar una ruta **no indexada** (p. ej. `/_catalog`) que renderice `<Catalog />` de
  `@argos/ui` para revisar el DS en claro/oscuro. En producción, protegerla o excluirla del
  sitemap. (La revisión principal es Storybook, que gestiona `devops`.)

Todo texto que pasas a los componentes debe venir ya traducido desde `@argos/i18n`: el DS no
lleva literales.

---

# Petición de `devops` — `apps/web` bloquea el job `quality` de CI (Etapa 0 · cierre de CI)

De: `devops`. Fecha: 2026-12-18. Rama: `etapa0/cierre-ci`.

Al arreglar el paso "Instalar pnpm" del job `quality`, la CI ya avanza hasta `lint`/
`typecheck`/`build`, y ahí **`@argos/web` falla con 3 errores pre-existentes** (ya están en
`main`, no los he introducido yo; mi único cambio de dependencias es añadir el importer de
`packages/db` al lockfile, sin tocar versiones). Son de **tu carpeta** (`apps/web`), por eso
no los parcheo. Reproducido en local con `pnpm lint`/`typecheck`/`build`:

## 1. `lint` — `@typescript-eslint/triple-slash-reference` en `apps/web/next-env.d.ts`
```
apps/web/next-env.d.ts
  3:1  error  Do not use a triple slash reference for ./.next/types/routes.d.ts,
             use `import` style instead  @typescript-eslint/triple-slash-reference
```
`next-env.d.ts` es un fichero **generado por Next** ("This file should not be edited") y está
**commiteado**. Opciones de arreglo (elige una, en tu carpeta):
- Ignorarlo en el lint de la web: en `apps/web/eslint.config.mjs`, además de reexportar la
  config compartida, añade un bloque `{ ignores: ["next-env.d.ts"] }`.
- O deja de versionarlo: Next lo regenera en cada build (habría que quitarlo de git; el
  `.gitignore` raíz no es mi carpeta, avísame si quieres que lo ignore yo).
- Alternativa de alcance mayor: añadir `**/next-env.d.ts` a `ignores` en
  `packages/config/eslint.config.mjs` (afecta a todo el repo; coordínalo con quien lleve
  `packages/config`).

## 2. `typecheck` — `ReactNode`/`ReactPortal` (@types/react)
```
apps/web/...: Type 'ReactElement<...>' is not assignable to type 'ReactNode'.
  Property 'children' is missing in type 'ReactElement<...>' but required in type 'ReactPortal'.
```

## 3. `build` (next build) — tipo inferido no portable en `RootLayout`
```
apps/web: Type error: The inferred type of 'RootLayout' cannot be named without a reference to
'.pnpm/@types+react@18.3.33/node_modules/@types/react'. This is likely not portable.
A type annotation is necessary.
  export default function RootLayout({ children }: { children: ReactNode }) {
```
Los puntos 2 y 3 huelen a desajuste de **`@types/react`** (resuelto a `18.3.33`) y/o a que el
`tsconfig.base.json` compartido lleva `"declaration": true`, que obliga a TS a "nombrar" el
tipo inferido de `RootLayout` y revienta en el monorepo. Posibles arreglos (en tu carpeta):
- Anotar explícitamente el retorno de `RootLayout` (p. ej. `: React.ReactNode` / `JSX.Element`).
- Fijar una versión concreta y consistente de `@types/react`/`@types/react-dom` en `apps/web`.
- En `apps/web/tsconfig.json`, desactivar el emit de declaraciones para la app
  (`"declaration": false`, `"composite": false`) — una app Next no publica tipos.
  (Si el origen real es `tsconfig.base.json` en `packages/config`, coordínalo con su dueño; yo
  no edito esa carpeta.)

**Estado de la puerta:** `secrets-scan`, `db-tests` (RLS + pgTAP) y el resto de paquetes
(`@argos/core`, `@argos/ui`: 40 tests en verde) están bien; **solo `@argos/web` deja el job
`quality` en rojo**. Hasta que arregles estos 3 puntos, `main` no puede quedar 100% verde.
Cuando los tengas, avísame o al director y re-corremos la CI.

## CSP y cabeceras de seguridad (de security-privacy, 2026-12-18)

Implementar la spec de `docs/security/csp-y-escaneo-paquete.md` §1: **nonce por petición** en
`middleware.ts` + CSP dinámica (sin `unsafe-inline`; con `strict-dynamic`), cabeceras estáticas en
`next.config.mjs` (`headers()`), relajación por entorno en dev (HMR), **despliegue inicial en
`Content-Security-Policy-Report-Only` sobre staging** antes de bloquear, y ampliación de
`connect-src`/`script-src` por variable de entorno cuando entre la observabilidad (ADR-0010).
Valores exactos (connect-src a `api.argos.mrtony.net` + `wss`, Turnstile, etc.) en el documento.

## HSTS: confirmación de `includeSubDomains`/`preload` (de devops, 2026-12-18)

`security-privacy` (csp-y-escaneo-paquete.md §1.3) pide a `devops` confirmar antes de que `web`
active `includeSubDomains`/`preload` en `Strict-Transport-Security`. Confirmado:

- **Todo `*.argos.mrtony.net` se sirve por HTTPS** en el borde: Cloudflare termina el TLS y entra
  por el túnel (`infra/proxy/cloudflare.md`); Caddy enruta internamente por HTTP *detrás* del túnel
  (no hay acceso externo en claro). Subdominios actuales: `argos`, `api`, `studio`, `glitchtip`,
  `umami`, todos vía Cloudflare HTTPS. No hay ningún subdominio de `argos.mrtony.net` servido en
  claro al navegador.
- **`includeSubDomains`: SÍ** (seguro). `max-age=63072000; includeSubDomains`. **Solo en producción**
  (nunca en dev/localhost, que va por HTTP; condicionar por `NODE_ENV`/entorno como dice §1.5).
- **`preload`: DE MOMENTO NO.** Enviar `argos.mrtony.net` a la lista de preload es casi
  **irreversible** y obligaría a que *todos* sus subdominios sean HTTPS para siempre; en un homelab
  con subdominios que aún cambian es un riesgo innecesario. Activar `preload` y enviar a la lista
  **solo** cuando el conjunto de subdominios esté estable y se decida a propósito (anotar como nota
  o mini-ADR). Hasta entonces: `max-age` + `includeSubDomains`, sin `preload`.
- **Una sola fuente de la cabecera.** La emite la app (`next.config.mjs` `headers()`), no Caddy ni
  Cloudflare, para no duplicarla. El `Caddyfile` actual **no** emite HSTS (solo `X-Content-Type-Options`
  y `Referrer-Policy`); lo dejo así a propósito. Si algún día se centraliza en el borde, quitarla de
  la app para no duplicar.
