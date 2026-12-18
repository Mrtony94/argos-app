// @argos/i18n — claves de traduccion de Argos.
// STUB de bootstrap (Etapa 0 · Cimientos). Reservado desde el dia uno porque todo texto
// visible es una clave de traduccion (CLAUDE.md). El catalogo real (es/en) lo aporta `i18n`.

export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

export const ARGOS_I18N_BOOTSTRAP = true as const;
