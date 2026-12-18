// @argos/ui — tokens del sistema de diseño de Argos.
//
// Fuente de verdad: la función `palette()` del lienzo (docs/design/codigo/*.dc.html) y
// la tabla de `docs/agents/design-system.md`. Copiados, no inventados.
//
// Se exportan como:
//   - objetos TS (`lightColors`, `darkColors`, `tokens`) para móvil y web;
//   - variables CSS (ver `./theme/css-variables.ts`);
//   - preset de tema Tailwind (ver `../tailwind-preset.ts`), ambos derivados de aquí.
//
// Todo valor numérico está en puntos (pt/px lógicos). Sin efectos de E/S: módulo puro.

export type ColorScheme = "light" | "dark";

/**
 * Colores semánticos de una paleta. Las mismas claves en claro y oscuro, de modo que
 * los componentes nunca dependen del esquema activo, solo del token.
 */
export interface ColorTokens {
  /** Fondo de pantalla. */
  bg: string;
  /** Superficie de tarjeta / panel sobre el fondo. */
  surface: string;
  /** Superficie secundaria (relleno sutil, pistas, chips). */
  surface2: string;
  /** Texto principal. */
  text: string;
  /** Texto secundario (etiquetas, apoyo). */
  textDim: string;
  /** Texto terciario (pies, metadatos). */
  textFaint: string;
  /** Borde de 1 pt. */
  border: string;
  /** Borde discontinuo (zonas de arrastre, vacíos). */
  borderDashed: string;
  /** Naranja Argos. */
  accent: string;
  /** Texto/icono sobre `accent`. */
  onAccent: string;
  /** Lima de marca (#C6FF3D en ambos esquemas; destaca sobre oscuro). */
  lime: string;
  /** Secundario contextual del lienzo: lima oscuro sobre claro, lima vivo sobre oscuro. */
  accent2: string;
  /** Texto/icono sobre `accent2`. */
  onAccent2: string;
  /** Tinta oscura de marca (texto sobre superficies claras muy saturadas). */
  ink: string;
  /** Pista de un toggle apagado. */
  trackOff: string;
  /** Pulgar de un toggle. */
  thumb: string;
  /** Relleno de barras/pistas inactivas. */
  barMuted: string;
  /** Fondo de la barra de navegación. */
  navBg: string;
  /** Borde de la barra de navegación. */
  navBorder: string;
  /** Texto de estado correcto. */
  successText: string;
  /** Fondo de estado correcto. */
  successBg: string;
  /** Texto de aviso. */
  warnText: string;
  /** Fondo de aviso. */
  warnBg: string;
  /** Texto/color de peligro. */
  danger: string;
  /** Fondo de peligro. */
  dangerBg: string;
  /** Texto destacado (acento suave). */
  highlightText: string;
  /** Fondo destacado. */
  highlightBg: string;
}

/** Paleta clara — copiada del `palette('light')` del lienzo. */
export const lightColors: ColorTokens = {
  bg: "#F5F6F8",
  surface: "#FFFFFF",
  surface2: "#EEF0F3",
  text: "#0F1115",
  textDim: "#4E5562",
  textFaint: "#636A77",
  border: "#E3E6EB",
  borderDashed: "#C9CED6",
  accent: "#FF5A1F",
  onAccent: "#0C0D10",
  lime: "#C6FF3D",
  accent2: "#4D6B00",
  onAccent2: "#FFFFFF",
  ink: "#0C0D10",
  trackOff: "#D3D7DE",
  thumb: "#FFFFFF",
  barMuted: "#D3D7DE",
  navBg: "#FFFFFF",
  navBorder: "#E3E6EB",
  successText: "#4D6B00",
  successBg: "#E6F4D7",
  warnText: "#8A5A00",
  warnBg: "#FFF4D6",
  danger: "#C62828",
  dangerBg: "#FDECEC",
  highlightText: "#A8420F",
  highlightBg: "#FFEDE3",
};

/** Paleta oscura — copiada del `palette('dark')` del lienzo. */
export const darkColors: ColorTokens = {
  bg: "#0C0D10",
  surface: "#16181D",
  surface2: "#1F2228",
  text: "#F3F4F6",
  textDim: "#A6ABB5",
  textFaint: "#8A909B",
  border: "#2A2E36",
  borderDashed: "#3B404A",
  accent: "#FF5A1F",
  onAccent: "#0C0D10",
  lime: "#C6FF3D",
  accent2: "#C6FF3D",
  onAccent2: "#0C0D10",
  ink: "#0C0D10",
  trackOff: "#2F333C",
  thumb: "#FFFFFF",
  barMuted: "#3A3F49",
  navBg: "#121418",
  navBorder: "#23262D",
  successText: "#C6FF3D",
  successBg: "#1A2412",
  warnText: "#F2C94C",
  warnBg: "#2B2410",
  danger: "#FF6B6B",
  dangerBg: "#2A1515",
  highlightText: "#F2B48C",
  highlightBg: "#241A13",
};

/** Paletas por esquema. */
export const colors: Record<ColorScheme, ColorTokens> = {
  light: lightColors,
  dark: darkColors,
};

/** Radios de esquina. 8 / 10 / 12 / 14 / 16 / 18 / 999 (lienzo). */
export const radii = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 14,
  "2xl": 16,
  "3xl": 18,
  pill: 999,
} as const;
export type RadiusToken = keyof typeof radii;

/** Unidad base de espaciado: 2 pt. */
export const SPACE_UNIT = 2;
/** Espaciado en múltiplos de 2 pt. `spacing(n)` = n · 2 pt. */
export const spacing = (steps: number): number => steps * SPACE_UNIT;

/** Escala de espaciado con nombre (todos múltiplos de 2 pt). */
export const space = {
  none: 0,
  xxs: spacing(1), // 2
  xs: spacing(2), // 4
  sm: spacing(3), // 6
  md: spacing(4), // 8
  lg: spacing(6), // 12
  xl: spacing(8), // 16
  "2xl": spacing(10), // 20
  "3xl": spacing(12), // 24
  "4xl": spacing(16), // 32
  "5xl": spacing(20), // 40
} as const;
export type SpaceToken = keyof typeof space;

/**
 * Tipografía. Dos familias:
 *   - `display` → Archivo (títulos; ancho 112 %, peso hasta 800).
 *   - `text`    → Schibsted Grotesk (texto corrido).
 *
 * Nota: `fontStretch` (112 %) solo lo aplica la web (CSS `font-stretch`). React Native
 * lo ignora silenciosamente; en móvil se usa la familia variable sin ensanchado.
 */
export const fontFamily = {
  display: "Archivo",
  text: "Schibsted Grotesk",
} as const;

export const displayFontStretch = "112%" as const;

/** URL de Google Fonts con las dos familias y sus ejes (la usa la web). */
export const googleFontsHref =
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..900&family=Schibsted+Grotesk:wght@400..800&display=swap";

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  extrabold: "800",
} as const;
export type FontWeightToken = keyof typeof fontWeight;

/** Escala tipográfica tomada de las pantallas del lienzo. */
export const fontSize = {
  tiny: 11,
  small: 12,
  label: 13,
  body: 15,
  base: 16,
  lg: 17,
  xl: 19,
  "2xl": 24,
  "3xl": 28,
} as const;
export type FontSizeToken = keyof typeof fontSize;

export const lineHeight = {
  tight: 1.1,
  snug: 1.3,
  normal: 1.5,
} as const;

/** Objetivo táctil mínimo accesible (pt). */
export const MIN_TOUCH_TARGET = 44;

/**
 * Factor máximo de escalado del tamaño de texto del sistema que soportan los
 * componentes (130 %). Móvil lo aplica con `maxFontSizeMultiplier`.
 */
export const MAX_FONT_SCALE = 1.3;

/** Duraciones de animación (ms). Se anulan con «movimiento reducido». */
export const motion = {
  instant: 0,
  fast: 120,
  base: 200,
  slow: 320,
} as const;

/** Bundle completo de tokens no cromáticos (compartidos por ambos esquemas). */
export const tokens = {
  radii,
  space,
  spacing,
  fontFamily,
  displayFontStretch,
  fontWeight,
  fontSize,
  lineHeight,
  motion,
  minTouchTarget: MIN_TOUCH_TARGET,
  maxFontScale: MAX_FONT_SCALE,
} as const;

export type Tokens = typeof tokens;
