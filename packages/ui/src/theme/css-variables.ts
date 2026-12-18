// @argos/ui — tokens como variables CSS (para la web / Tailwind). Módulo puro.
//
// Genera:
//   - `cssVariablesForScheme(scheme)` → mapa `{ '--argos-accent': '#FF5A1F', ... }`
//   - `rootCssText()` → hoja `:root { ... }` (claro) + `.dark { ... }` y respeto de
//     `prefers-color-scheme`, lista para inyectar en la web.

import {
  colors,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  radii,
  space,
  type ColorScheme,
  type ColorTokens,
} from "../tokens.js";

const PREFIX = "--argos";

/** camelCase → kebab-case (`textDim` → `text-dim`). */
function kebab(key: string): string {
  return key.replace(/[A-Z0-9]+/g, (m) => `-${m.toLowerCase()}`);
}

/** Variables CSS de color para un esquema. */
export function cssColorVariables(scheme: ColorScheme): Record<string, string> {
  const palette: ColorTokens = colors[scheme];
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(palette)) {
    out[`${PREFIX}-${kebab(key)}`] = value;
  }
  return out;
}

/** Variables CSS que no dependen del esquema (radios, espaciado, tipografía). */
export function cssStaticVariables(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(radii)) {
    out[`${PREFIX}-radius-${kebab(key)}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(space)) {
    out[`${PREFIX}-space-${kebab(key)}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(fontSize)) {
    out[`${PREFIX}-font-size-${kebab(key)}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(fontWeight)) {
    out[`${PREFIX}-font-weight-${kebab(key)}`] = value;
  }
  for (const [key, value] of Object.entries(lineHeight)) {
    out[`${PREFIX}-line-height-${kebab(key)}`] = `${value}`;
  }
  out[`${PREFIX}-font-display`] = `'${fontFamily.display}', sans-serif`;
  out[`${PREFIX}-font-text`] = `'${fontFamily.text}', sans-serif`;
  return out;
}

/** Todas las variables de un esquema (color + estáticas). */
export function cssVariablesForScheme(scheme: ColorScheme): Record<string, string> {
  return { ...cssStaticVariables(), ...cssColorVariables(scheme) };
}

function toBlock(vars: Record<string, string>, indent = "  "): string {
  return Object.entries(vars)
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join("\n");
}

/**
 * Hoja CSS completa:
 *   - `:root` con las variables estáticas + la paleta clara (por defecto);
 *   - `.dark` y `@media (prefers-color-scheme: dark)` con la paleta oscura.
 * La clase `.dark` tiene prioridad para permitir forzar el tema desde la app.
 */
export function rootCssText(): string {
  const root = { ...cssStaticVariables(), ...cssColorVariables("light") };
  const dark = cssColorVariables("dark");
  return [
    `:root {\n${toBlock(root)}\n}`,
    `@media (prefers-color-scheme: dark) {\n  :root:not(.light) {\n${toBlock(dark, "    ")}\n  }\n}`,
    `:root.dark {\n${toBlock(dark)}\n}`,
    "",
  ].join("\n\n");
}
