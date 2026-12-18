// ESLint flat config compartida de Argos.
//
// Incluye las REGLAS DE LIMITES DE DEPENDENCIA del monorepo (docs/architecture/monorepo.md §3):
//   - `core`  no importa `ui`, ni apps, ni `@supabase/supabase-js`, ni React/React Native.
//   - `ui`    no importa apps.
//   - apps    no se importan entre si.
//   - nadie importa tablas privadas (solo el esquema `api` via supabase-js en las apps/edge).
//
// Se usa `no-restricted-imports` por zona (resuelve especificadores `@argos/*` sin resolver
// adicional). El fichero raiz `eslint.config.mjs` reexporta esta configuracion para que
// ESLint la aplique a todo el repo.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import globals from "globals";

/** Mensaje comun para violaciones de limites. */
const B = "Limite de dependencia (monorepo.md §3): ";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/.expo/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/*.tsbuildinfo",
      "infra/**",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,

  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.es2022 },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },

  // --- core: puro. Sin ui, sin apps, sin supabase-js, sin React ---
  {
    files: ["packages/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@argos/ui", message: B + "core no puede importar ui." },
            { name: "@argos/mobile", message: B + "core no puede importar apps." },
            { name: "@argos/web", message: B + "core no puede importar apps." },
            {
              name: "@supabase/supabase-js",
              message: B + "core es puro, sin acceso a datos (ADR-0008).",
            },
            { name: "react", message: B + "core no puede depender de React." },
            { name: "react-native", message: B + "core no puede depender de React Native." },
          ],
          patterns: [
            {
              group: ["@argos/ui/*", "@argos/mobile/*", "@argos/web/*"],
              message: B + "core solo contiene logica/tipos/Zod puros.",
            },
          ],
        },
      ],
    },
  },

  // --- ui: depende solo de core (+ React/RN). No conoce apps ni la BD ---
  {
    files: ["packages/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@argos/mobile", message: B + "ui no puede importar apps." },
            { name: "@argos/web", message: B + "ui no puede importar apps." },
            {
              name: "@supabase/supabase-js",
              message: B + "ui no accede a la base de datos.",
            },
          ],
          patterns: [
            {
              group: ["@argos/mobile/*", "@argos/web/*"],
              message: B + "ui no puede importar apps.",
            },
          ],
        },
      ],
    },
  },

  // --- apps: no se importan entre si ---
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "@argos/mobile", message: B + "las apps no se importan entre si." }],
          patterns: [
            { group: ["@argos/mobile/*"], message: B + "las apps no se importan entre si." },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/mobile/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "@argos/web", message: B + "las apps no se importan entre si." }],
          patterns: [
            { group: ["@argos/web/*"], message: B + "las apps no se importan entre si." },
          ],
        },
      ],
    },
  },

  // --- Config y scripts de Node ---
  {
    files: ["**/*.config.{js,mjs,cjs}", "**/*.cjs"],
    languageOptions: { globals: { ...globals.node } },
  },
);
