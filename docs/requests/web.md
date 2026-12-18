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
