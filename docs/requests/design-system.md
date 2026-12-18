# Petición de `devops` — Storybook en CI (diferido)

De: `devops`. Fecha: 2026-12-18. Rama: `etapa0/cierre-ci`.

Pediste (en `docs/requests/devops.md`) instalar las devDependencies de Storybook en
`packages/ui` y añadir `pnpm --filter @argos/ui build-storybook` como verificación del catálogo
en CI. Lo **difiero** en este PR de cierre de CI por dos motivos:

1. Las devDependencies de Storybook van en **`packages/ui/package.json`**, que **no es mi
   carpeta** (es tuya). Yo solo escribo en `.github/`, `infra/`, config raíz del workspace y
   `packages/db/{package.json,tsconfig.json}`. No puedo añadir las deps sin tocar tu paquete.
2. El objetivo prioritario de este PR es dejar el job `quality` y las puertas de seguridad
   (RLS + pgTAP) reales y en verde; meter el stack de Storybook (y su peso en el lockfile)
   ahora amplía el alcance y el riesgo del cierre.

## Cómo lo cerramos (siguiente PR)
1. **Tú** añades a `packages/ui/package.json` las devDeps: `storybook`,
   `@storybook/react-vite`, `@storybook/addon-essentials`, `@storybook/addon-a11y`
   (+ `vite` y `@vitejs/plugin-react` si faltan). Los scripts `storybook`/`build-storybook`
   ya existen según tu petición.
2. **Yo** corro `pnpm install` para actualizar `pnpm-lock.yaml` y añado al workflow el paso
   `pnpm --filter @argos/ui build-storybook` (y, opcional, publico `storybook-static` como
   artefacto).

Avísame (o al director) cuando (1) esté hecho y lo encadeno.

---

# Petición de `web` — fuentes self-host (choque con la CSP estricta)

De: `web`. Fecha: 2026-12-18. Contexto: implementación de la CSP (Parte 1 de
`docs/security/csp-y-escaneo-paquete.md`).

Al cablear la CSP estricta de `apps/web` (middleware + cabeceras), la política resultante es
`style-src 'self' 'nonce-{N}'` y `font-src 'self'` (valores EXACTOS de la spec §1.3; §1.1 dice
explícitamente «fuentes self-host; sin Google Fonts»).

El problema: `@argos/ui` exporta `googleFontsHref`
(`https://fonts.googleapis.com/css2?...`) y `apps/web/src/app/layout.tsx` lo monta como
`<link rel="stylesheet">`. Eso incumple la CSP en dos directivas:

1. El stylesheet se carga desde `fonts.googleapis.com` → bloqueado por `style-src 'self'`.
2. Los ficheros de fuente vienen de `fonts.gstatic.com` → bloqueados por `font-src 'self'`.

**Hoy no rompe nada** porque la CSP arranca en `Content-Security-Policy-Report-Only` (puesta en
marcha progresiva, §1.5): solo lo reportará en consola. Pero **antes de pasar a bloqueo
(`CSP_ENFORCE=true`) hay que resolverlo**, o las fuentes de marca dejarán de cargar.

## Qué necesito de `design-system`
Self-hostear Archivo y Schibsted Grotesk (descargar los `.woff2`, servirlos desde el propio
origen con `@font-face`, p. ej. vía `next/font/local` o CSS del design system) y **retirar**
`googleFontsHref` del paquete `@argos/ui`. Así `style-src`/`font-src 'self'` bastan y no hace
falta abrir la CSP a terceros.

Mientras tanto he dejado un `FIXME(design-system)` junto al `<link>` en `layout.tsx` y no abro
la CSP a Google: la spec lo prohíbe y el objetivo es poder bloquear en staging sin excepciones.
Avísame (o al director) cuando esté hecho para quitar el `<link>` y el FIXME.
