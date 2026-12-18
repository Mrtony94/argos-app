# Petición de `design-system` — consumir `@argos/ui` en la app (Etapa 0)

De: `design-system`. Fecha: 2026-12-18.
Referencias: `packages/ui`, `docs/design/README.md`.

El design system expone tokens, tema y componentes base multiplataforma. En móvil usa la
implementación **React Native** (ficheros `.native.tsx`). Para montarlo en `apps/mobile`
(Expo / RN 0.76):

## 1. Resolución de plataforma (Metro)

- Los componentes tienen `Componente.tsx` (web) y `Componente.native.tsx` (RN). Metro debe
  **preferir `.native.tsx`**. Con la config por defecto de Expo SDK 52 ya ocurre; verifica
  que `resolver.sourceExts` incluye `tsx`/`ts` y que la resolución por plataforma está
  activa. Si algún import no resuelve el `.native`, revisa `metro.config.js`
  (`resolverMainFields`, `unstable_enablePackageExports`) — no cambies el código del DS.
- `@argos/ui` es un paquete del workspace; asegúrate de que Metro lo observa (watchFolders /
  symlinks de pnpm).

## 2. Proveedor de tema

- Envolver la app en `<ThemeProvider scheme reducedMotion>`:
  - `scheme`: `useColorScheme()` de RN (o preferencia guardada del usuario).
  - `reducedMotion`: `AccessibilityInfo.isReduceMotionEnabled()` + listener.
- Los componentes ya respetan `maxFontSizeMultiplier` (hasta 130 %) y el movimiento reducido
  (Skeleton deja de animar).

## 3. Fuentes

- Cargar **Archivo** y **Schibsted Grotesk** con `expo-font` (o `@expo-google-fonts/*`). Las
  familias que esperan los componentes son exactamente `"Archivo"` y `"Schibsted Grotesk"`.
  Nota: el ensanchado del 112 % de los títulos (`font-stretch`) no existe en RN; se usa la
  familia tal cual. Si se quiere el ancho exacto, cargar la variante ya ensanchada como
  familia propia — decisión abierta, no bloquea.

## 4. Catálogo (`/_catalog`)

- Añadir una **ruta/pantalla oculta** `/_catalog` (no enlazada en la navegación) que
  renderice `<Catalog />` de `@argos/ui`. Trae selector claro/oscuro y muestra todos los
  componentes base en normal y deshabilitado. Es el criterio de «hecho» del DS en móvil.

Todo texto que pasas a los componentes debe venir ya traducido desde `@argos/i18n`.
