// @argos/ui — helpers de estilo compartidos por las implementaciones web y nativa.
// Módulo puro (sin React). Los resolvers devuelven descriptores neutros (colores y
// números) que cada plataforma traduce a su sistema de estilos.

import { radii, type ColorTokens } from "../tokens.js";

export const DISABLED_OPACITY = 0.45;

export interface SurfaceColors {
  backgroundColor: string;
  color: string;
  borderColor: string;
  borderWidth: number;
}

/** Radio por nombre de token. */
export function radius(token: keyof typeof radii): number {
  return radii[token];
}

/** Colores de una variante de botón según la paleta y el esquema activos. */
export type ButtonVariant = "accent" | "dark" | "ghost" | "danger";

export function buttonColors(
  variant: ButtonVariant,
  c: ColorTokens,
  scheme: "light" | "dark",
): SurfaceColors {
  switch (variant) {
    case "accent":
      return {
        backgroundColor: c.accent,
        color: c.onAccent,
        borderColor: c.accent,
        borderWidth: 0,
      };
    case "dark":
      // Botón de alto contraste: relleno con el color de texto, texto con el de fondo.
      return { backgroundColor: c.text, color: c.bg, borderColor: c.text, borderWidth: 0 };
    case "ghost":
      return { backgroundColor: c.surface, color: c.text, borderColor: c.border, borderWidth: 1 };
    case "danger":
      return {
        backgroundColor: c.danger,
        color: scheme === "light" ? "#FFFFFF" : c.ink,
        borderColor: c.danger,
        borderWidth: 0,
      };
  }
}

/** Colores de una variante de badge. */
export type BadgeVariant = "ok" | "warn" | "off" | "hot" | "danger";

export function badgeColors(variant: BadgeVariant, c: ColorTokens): SurfaceColors {
  switch (variant) {
    case "ok":
      return {
        backgroundColor: c.successBg,
        color: c.successText,
        borderColor: "transparent",
        borderWidth: 0,
      };
    case "warn":
      return {
        backgroundColor: c.warnBg,
        color: c.warnText,
        borderColor: "transparent",
        borderWidth: 0,
      };
    case "off":
      return {
        backgroundColor: c.surface2,
        color: c.textDim,
        borderColor: c.border,
        borderWidth: 1,
      };
    case "hot":
      return {
        backgroundColor: c.highlightBg,
        color: c.highlightText,
        borderColor: "transparent",
        borderWidth: 0,
      };
    case "danger":
      return {
        backgroundColor: c.dangerBg,
        color: c.danger,
        borderColor: "transparent",
        borderWidth: 0,
      };
  }
}
