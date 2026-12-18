// @argos/ui — design system de Argos.
//
// Tokens (paleta del lienzo, tipografía Archivo + Schibsted Grotesk, radios y espaciado),
// tema (CSS variables + preset Tailwind + proveedor React), utilidades de accesibilidad
// (contraste WCAG) y componentes base multiplataforma (web + React Native).
//
// Depende solo de @argos/core y de React/React Native (monorepo.md §3). Nunca de apps ni BD.
// Todo texto visible lo pasa la app ya traducido (@argos/i18n): el DS no lleva literales.

export * from "./tokens.js";
export * from "./a11y/contrast.js";
export * from "./theme/ThemeProvider.js";
export * from "./theme/css-variables.js";
export { argosTailwindPreset } from "./theme/tailwind-preset.js";
export * from "./components/index.js";
export { Catalog, CatalogPanel } from "./catalog/index.js";
