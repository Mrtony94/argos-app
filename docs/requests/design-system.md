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
