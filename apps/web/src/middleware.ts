// Middleware raiz de Argos web.
//
// Responsabilidad UNICA de la CSP (spec: docs/security/csp-y-escaneo-paquete.md
// §1.4): genera un nonce por peticion, lo pasa a los Server Components en la
// cabecera de peticion `x-nonce`, y compone la CSP de la respuesta con ese nonce.
//
// Report-Only por defecto (puesta en marcha progresiva, §1.5): hasta validar en
// staging (Report-Only + OWASP ZAP) la CSP se emite como
// `Content-Security-Policy-Report-Only` y NO bloquea nada. Para pasar a bloqueo,
// definir la env `CSP_ENFORCE=true` (emite `Content-Security-Policy`).
//
// Observabilidad (GlitchTip/Umami) DIFERIDA (ADR-0010): sus origenes no se
// incluyen hoy. Cuando se activen, se leeran de las envs publicas de abajo (§1.6)
// sin tocar hosts fijos en el codigo.
//
// NOTA (auth SSR): cuando entre `@supabase/ssr` en Etapa 1, su refresco de sesion
// (updateSession) debe componerse EN ESTE MISMO middleware, preservando las
// cookies que devuelve el cliente de Supabase. Patron:
//   1) crear la respuesta de Supabase (con sus cookies),
//   2) copiar esas cookies a la respuesta final,
//   3) anadir la CSP a esa respuesta final.
// Hoy no hay auth SSR, asi que el middleware solo aplica la CSP.

import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy, generateNonce } from "@/lib/csp";

/** Extrae el origen (scheme://host) de una URL; null si es invalida o vacia. */
function toOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest): NextResponse {
  const nonce = generateNonce();
  const isProduction = process.env.NODE_ENV === "production";
  const enforce = process.env.CSP_ENFORCE === "true";

  // §1.6 (diferido): origenes de observabilidad por env publica. Hoy no definidas.
  const glitchtipOrigin = toOrigin(process.env.NEXT_PUBLIC_GLITCHTIP_DSN);
  const umamiOrigin = toOrigin(process.env.NEXT_PUBLIC_UMAMI_URL);
  const extraConnectSrc = [glitchtipOrigin, umamiOrigin].filter((o): o is string => o !== null);
  // Umami carga su script.js; con nonce + strict-dynamic bastaria, pero se lista
  // el host como respaldo para navegadores sin strict-dynamic.
  const extraScriptSrc = umamiOrigin ? [umamiOrigin] : [];

  const csp = buildContentSecurityPolicy({
    nonce,
    isProduction,
    devHost: isProduction ? undefined : request.nextUrl.host,
    extraConnectSrc,
    extraScriptSrc,
  });

  // El nonce viaja a los Server Components en la cabecera de peticion.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // Next.js extrae el nonce del header `Content-Security-Policy` de la PETICION
  // para propagarlo a sus <script> de hidratacion. Este header de peticion NO se
  // envia al navegador; es interno al render. Por eso siempre va con el nombre
  // de bloqueo aunque la respuesta salga en Report-Only.
  requestHeaders.set("content-security-policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  // La respuesta al navegador: Report-Only por defecto; bloqueo si CSP_ENFORCE.
  const headerName = enforce
    ? "Content-Security-Policy"
    : "Content-Security-Policy-Report-Only";
  response.headers.set(headerName, csp);

  return response;
}

// El matcher excluye estaticos (no pagan el coste del nonce) y las peticiones de
// prefetch del router. Cubre paginas y rutas dinamicas; las cabeceras estaticas
// de seguridad las pone next.config.mjs para TODAS las respuestas.
export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff|woff2|ttf|otf|eot)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
