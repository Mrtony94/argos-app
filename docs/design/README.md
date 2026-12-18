# Argos — Design System (`@argos/ui`)

Sistema de diseño de Argos: **tokens**, **tema** (claro/oscuro) y **componentes base**
reutilizables por la app móvil (Expo/React Native) y la web (Next.js). La referencia visual
es el lienzo (`docs/design/LEEME.md`, capturas y `codigo/*.dc.html`); los valores están
**copiados del `palette()` del lienzo**, no inventados.

> Regla transversal: **todo texto visible es una clave de traducción** (`@argos/i18n`). Los
> componentes del DS **no llevan literales**: reciben el texto ya traducido desde la app.

## Tokens (`packages/ui/src/tokens.ts`)

- **Color** (semántico, mismas claves en claro y oscuro): `bg`, `surface`, `surface2`,
  `text`, `textDim`, `textFaint`, `border`, `borderDashed`, `accent` (#FF5A1F), `onAccent`,
  `lime` (#C6FF3D), `accent2`, `onAccent2`, `ink` (#0C0D10), `trackOff`, `thumb`, `barMuted`,
  `navBg`, `navBorder`, y estados `success/warn/danger/highlight` con su `…Text` y `…Bg`.
  - `lime` es el lima de marca (#C6FF3D en ambos esquemas, como fija la tabla del agente).
  - `accent2` es el secundario **contextual** del lienzo: lima oscuro (#4D6B00) sobre claro,
    lima vivo (#C6FF3D) sobre oscuro, para que el texto de estado cumpla contraste.
- **Radios:** 8 / 10 / 12 / 14 / 16 / 18 / 999 (`sm…3xl`, `pill`).
- **Espaciado:** múltiplos de 2 pt (`space` con nombres + helper `spacing(n) = n·2`).
- **Tipografía:** `Archivo` (títulos, ancho 112 %, peso hasta 800) y `Schibsted Grotesk`
  (texto). Escala de tamaños tomada de las pantallas. `googleFontsHref` para la web.
- **Accesibilidad:** `MIN_TOUCH_TARGET = 44`, `MAX_FONT_SCALE = 1.3`, `motion`.

Se exportan de tres formas:

- **TS:** `lightColors`, `darkColors`, `colors`, `tokens`, etc.
- **Variables CSS:** `rootCssText()` y `cssVariablesForScheme()` (`src/theme/css-variables.ts`).
- **Preset Tailwind:** `argosTailwindPreset` (`@argos/ui/tailwind-preset`), mapea cada token a
  su `var(--argos-*)`, con `darkMode: 'class'`.

## Tema

`ThemeProvider` (React, compartido) da a los componentes la paleta del esquema activo y la
preferencia de movimiento reducido. Hooks: `useArgosTheme()`, `useColors()`. La app decide el
`scheme` y `reducedMotion` (ver `docs/requests/web.md` y `docs/requests/mobile.md`).

## Estrategia multiplataforma — **ficheros `.tsx` / `.native.tsx`**

Cada componente tiene dos implementaciones con el **mismo API**:

- `Componente.tsx` → **web (DOM)**, usa elementos HTML y estilos en línea / variables CSS.
  Es también la que resuelven `tsc` y webpack/Next.
- `Componente.native.tsx` → **React Native**, usa `View/Text/Pressable/TextInput` y
  `StyleSheet`. Metro la prefiere automáticamente.

La lógica de estilos común (mapeo variante→color, contraste, pasos del stepper) vive en
módulos **puros** (`styleUtils.ts`, `*.types.ts`) y se testea sin DOM.

**Por qué esta opción y no otras:** evita meter `react-native-web` en Next.js (sería un
cambio de stack para la web, que hoy es React DOM puro) y evita el peso/acoplamiento de
Tamagui. Cada plataforma usa su idioma nativo y los **tokens** garantizan que se vean igual.
Excepciones de plataforma: `Table` está pensada para web (en móvil se apila) y `Sheet` para
móvil (en web es un diálogo inferior); ambas existen en las dos plataformas para no romper
importaciones.

## Componentes base

`Button` (accent/dark/ghost/danger), `Badge` (ok/warn/off/hot/danger), `Card`, `DarkCard`,
`Tabs` (segmentadas), `Chip`, `Toggle`, `Stepper` (+/−), `Input`, `ListRow`, `KPI`,
`Table` (web), `Sheet` (móvil), `EmptyState`, `Skeleton`.

Todos cubren **claro, oscuro y deshabilitado**, llevan etiquetas accesibles (`aria-*` en web,
`accessibilityRole`/`accessibilityLabel`/`accessibilityState` en RN), respetan el objetivo
táctil de 44 pt y el escalado de texto hasta 130 % en móvil.

## Accesibilidad

- **Contraste AA comprobado por test** (`src/a11y/contrast.ts` + `contrast.test.ts`): todas
  las parejas texto/fondo reales de ambas paletas cumplen 4.5:1, y cada variante de
  `Button`/`Badge` también (`styleUtils.test.ts`). Utilidades `contrastRatio`, `meetsContrast`.
- Movimiento reducido: `Skeleton` deja de animar; las transiciones se anulan.

## Catálogo

- **Storybook (web):** `.storybook/` + `stories/Catalog.stories.tsx` (claro y oscuro). Las
  dependencias de Storybook las instala `devops` y la CI corre `build-storybook`
  (ver `docs/requests/devops.md`). El addon `addon-a11y` muestra el chequeo de accesibilidad.
- **App (`/_catalog`):** componente `Catalog` exportado por `@argos/ui`; `mobile` monta la
  pantalla oculta (ver `docs/requests/mobile.md`).

## Verificación (hoy, en verde)

`pnpm --filter @argos/ui` → `lint`, `typecheck`, `build` y `test` (40 tests, incluido el
contraste AA) pasan. Storybook queda pendiente de instalación por `devops`.

## Pendiente para sus épicas (NO en la Etapa 0)

Componentes específicos de feature, cada uno en su etapa:

- `Anatomy` (músculos iluminados; basado en **react-native-body-highlighter**, MIT; web+móvil).
- `PosePreview` (miniatura del maniquí).
- `PlatesBar` (calculadora de discos).
- `OccupancyBar` (apuntados/plazas).
- `HeatLane` (simulacro Hyrox).
- `RaceCard` (tarjeta de carrera exportable a imagen).
- `SignaturePad` (firma de documentos).

Se construirán sobre estos tokens y componentes base cuando llegue su épica.
