"use client";
// @argos/ui — contexto de tema compartido (web y móvil). Solo depende de React.
//
// Los componentes base leen los colores del esquema activo con `useArgosTheme()`,
// de forma que no conocen si están en claro u oscuro: solo consumen tokens.

import { createContext, createElement, useContext, useMemo, type ReactNode } from "react";
import { colors, tokens, type ColorScheme, type ColorTokens, type Tokens } from "../tokens.js";

export interface ArgosTheme {
  /** Esquema activo. */
  scheme: ColorScheme;
  /** Paleta resuelta del esquema activo. */
  colors: ColorTokens;
  /** Tokens no cromáticos (radios, espaciado, tipografía…). */
  tokens: Tokens;
  /**
   * El usuario pidió reducir el movimiento (sistema). Los componentes acortan o
   * anulan sus animaciones cuando es `true`.
   */
  reducedMotion: boolean;
}

const ArgosThemeContext = createContext<ArgosTheme | null>(null);

export interface ThemeProviderProps {
  /** Esquema a aplicar. Por defecto `"light"`. */
  scheme?: ColorScheme;
  /** Preferencia de movimiento reducido del sistema. Por defecto `false`. */
  reducedMotion?: boolean;
  children: ReactNode;
}

/**
 * Proveedor de tema. Las apps deciden el `scheme` (p. ej. desde `Appearance` en
 * móvil o `matchMedia('(prefers-color-scheme: dark)')` + clase `.dark` en web) y
 * `reducedMotion` (`AccessibilityInfo` / `prefers-reduced-motion`).
 */
export function ThemeProvider({
  scheme = "light",
  reducedMotion = false,
  children,
}: ThemeProviderProps) {
  const value = useMemo<ArgosTheme>(
    () => ({ scheme, colors: colors[scheme], tokens, reducedMotion }),
    [scheme, reducedMotion],
  );
  return createElement(ArgosThemeContext.Provider, { value }, children);
}

/** Tema activo. Si no hay proveedor, devuelve el tema claro por defecto. */
export function useArgosTheme(): ArgosTheme {
  const ctx = useContext(ArgosThemeContext);
  if (ctx) return ctx;
  return { scheme: "light", colors: colors.light, tokens, reducedMotion: false };
}

/** Atajo: solo la paleta de color del esquema activo. */
export function useColors(): ColorTokens {
  return useArgosTheme().colors;
}
