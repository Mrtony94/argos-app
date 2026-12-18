// @argos/ui — utilidades de contraste WCAG. Módulo puro (sin React, sin E/S).
//
// Implementa el cálculo de luminancia relativa y ratio de contraste de WCAG 2.1
// para poder comprobar en test que las paletas de Argos cumplen AA.

/** Umbrales de ratio de contraste WCAG. */
export const WCAG = {
  /** Texto normal, nivel AA. */
  AA_NORMAL: 4.5,
  /** Texto grande (≥ 24 px, o ≥ 18.66 px en negrita), nivel AA. */
  AA_LARGE: 3,
  /** Componentes de interfaz y gráficos, nivel AA. */
  AA_UI: 3,
  /** Texto normal, nivel AAA. */
  AAA_NORMAL: 7,
} as const;

/** Convierte `#RGB` o `#RRGGBB` a sus componentes 0–255. */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6 || /[^0-9a-fA-F]/.test(full)) {
    throw new Error(`Color hex no válido: "${hex}"`);
  }
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

/** Luminancia relativa (WCAG 2.1) de un color hex. Rango 0–1. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value: number): number => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Ratio de contraste entre dos colores hex (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** ¿El par cumple el umbral dado? (por defecto AA texto normal, 4.5). */
export function meetsContrast(
  foreground: string,
  background: string,
  threshold: number = WCAG.AA_NORMAL,
): boolean {
  return contrastRatio(foreground, background) >= threshold;
}
