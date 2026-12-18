// Content-Security-Policy y nonce por peticion para Argos web.
//
// Fuente unica de la CSP (spec: docs/security/csp-y-escaneo-paquete.md §1.2-§1.5).
// La CSP la aplica SIEMPRE el middleware (`middleware.ts`), porque el nonce cambia
// por respuesta. Las cabeceras estaticas que NO dependen del nonce viven en
// `next.config.mjs` (headers()). No dupliques la CSP en los dos sitios.
//
// Estrategia estricta: sin 'unsafe-inline' en script-src. Nonce por peticion +
// 'strict-dynamic'. En desarrollo se relajan script-src/connect-src (§1.5); en
// produccion, jamas.

/** Origen de la API (Kong/Supabase) tras Cloudflare. HTTPS para REST/auth/storage. */
export const API_ORIGIN = "https://api.argos.mrtony.net";
/** Origen WebSocket de Realtime. */
export const API_WS_ORIGIN = "wss://api.argos.mrtony.net";
/** Host del widget/iframe de Cloudflare Turnstile (ADR-0009). */
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

export interface CspOptions {
  /** Nonce base64 (>=128 bits) generado para esta peticion. */
  nonce: string;
  /** true en produccion: habilita upgrade-insecure-requests y prohibe eval. */
  isProduction: boolean;
  /**
   * Host de desarrollo para el WebSocket de HMR (p. ej. "localhost:3000").
   * Solo se usa cuando isProduction === false.
   */
  devHost?: string | undefined;
  /**
   * Origenes extra para connect-src. Previsto para GlitchTip/Umami cuando se
   * active la observabilidad (ADR-0010, §1.6). Hoy vacio.
   */
  extraConnectSrc?: readonly string[];
  /**
   * Origenes extra para script-src. Previsto para el script.js de Umami (§1.6).
   * Hoy vacio.
   */
  extraScriptSrc?: readonly string[];
}

/**
 * Genera un nonce aleatorio (16 bytes = 128 bits) en base64, usando Web Crypto
 * (disponible en el runtime Edge del middleware). Nuevo por peticion.
 */
export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/**
 * Construye el valor de la cabecera Content-Security-Policy (una sola linea)
 * con los valores EXACTOS de la spec §1.3, mas las relajaciones de dev (§1.5).
 */
export function buildContentSecurityPolicy(options: CspOptions): string {
  const { nonce, isProduction, devHost, extraConnectSrc = [], extraScriptSrc = [] } = options;

  // script-src: sin unsafe-inline en prod. En dev, Next usa eval para HMR/React
  // Refresh => se anade 'unsafe-eval' (y 'unsafe-inline' que el runtime de dev
  // exige; strict-dynamic lo ignora en navegadores CSP3, pero no estorba).
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    TURNSTILE_ORIGIN,
    ...extraScriptSrc,
  ];
  if (!isProduction) {
    scriptSrc.push("'unsafe-eval'", "'unsafe-inline'");
  }

  // connect-src: estricto (self + API + WS). En dev se anade el WebSocket de HMR.
  const connectSrc = ["'self'", API_ORIGIN, API_WS_ORIGIN, ...extraConnectSrc];
  if (!isProduction) {
    connectSrc.push("ws://localhost:*", "http://localhost:*");
    if (devHost) {
      connectSrc.push(`ws://${devHost}`, `http://${devHost}`);
    }
  }

  const directives: Array<[string, string[]] | [string]> = [
    ["default-src", ["'self'"]],
    ["script-src", scriptSrc],
    ["style-src", ["'self'", `'nonce-${nonce}'`]],
    ["img-src", ["'self'", "data:", "blob:", API_ORIGIN]],
    ["font-src", ["'self'"]],
    ["connect-src", connectSrc],
    ["frame-src", [TURNSTILE_ORIGIN]],
    ["frame-ancestors", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["object-src", ["'none'"]],
  ];

  // upgrade-insecure-requests solo en prod: en dev localhost va por HTTP y
  // forzar HTTPS en subrecursos romperia el HMR. (§1.5: sin HSTS en dev.)
  if (isProduction) {
    directives.push(["upgrade-insecure-requests"]);
  }

  return directives
    .map((d) => (d.length === 1 ? d[0] : `${d[0]} ${(d[1] as string[]).join(" ")}`))
    .join("; ");
}
