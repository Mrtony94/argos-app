// @argos/ui — preset de tema Tailwind para la web. Módulo puro.
//
// Mapea cada token a su variable CSS (`var(--argos-*)`), de modo que las utilidades
// de Tailwind (`bg-surface`, `text-accent`, `rounded-2xl`…) siguen el esquema activo
// (claro/oscuro) sin recompilar. La web debe: (1) incluir `rootCssText()` una vez y
// (2) usar `darkMode: 'class'` con la clase `.dark` en `<html>`.

import { fontSize, lightColors, radii, space } from "../tokens.js";

function kebab(key: string): string {
  return key.replace(/[A-Z0-9]+/g, (m) => `-${m.toLowerCase()}`);
}

function colorVars(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(lightColors)) {
    out[kebab(key)] = `var(--argos-${kebab(key)})`;
  }
  return out;
}

function radiusVars(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(radii)) {
    out[key] = `var(--argos-radius-${kebab(key)})`;
  }
  return out;
}

function spaceVars(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(space)) {
    out[key] = `var(--argos-space-${kebab(key)})`;
  }
  return out;
}

function fontSizeVars(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(fontSize)) {
    out[key] = `var(--argos-font-size-${kebab(key)})`;
  }
  return out;
}

/** Preset de tema Tailwind de Argos. Se pasa en `presets: [argosTailwindPreset]`. */
export const argosTailwindPreset = {
  darkMode: "class" as const,
  theme: {
    extend: {
      colors: colorVars(),
      borderRadius: radiusVars(),
      spacing: spaceVars(),
      fontSize: fontSizeVars(),
      fontFamily: {
        display: ["Archivo", "sans-serif"],
        text: ["Schibsted Grotesk", "sans-serif"],
      },
    },
  },
};

export default argosTailwindPreset;
