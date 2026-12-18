/**
 * Configuracion Prettier compartida de Argos.
 * Uso en cada paquete: `export { default } from "@argos/config/prettier";`
 */
/** @type {import("prettier").Config} */
const config = {
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 100,
  tabWidth: 2,
  endOfLine: "lf",
};

export default config;
