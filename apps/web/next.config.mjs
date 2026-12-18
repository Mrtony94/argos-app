// Cabeceras de seguridad ESTATICAS (no dependen del nonce) — spec §1.3/§1.4.
// La CSP NO va aqui: es responsabilidad unica del middleware (nonce por peticion).
// Estas valen igual en todas las respuestas => se ponen aqui, mas barato, y
// cubren tambien respuestas que no pasan por el matcher del middleware.
const isProduction = process.env.NODE_ENV === "production";

/** @type {Array<{ key: string, value: string }>} */
const securityHeaders = [
  // nosniff: evita que el navegador adivine el tipo MIME.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Referrer: solo el origen al cruzar a otro sitio.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Respaldo anti-clickjacking para navegadores viejos (frame-ancestors manda en los modernos).
  { key: "X-Frame-Options", value: "DENY" },
  // Se deniega todo por defecto; cada feature (camara, geoloc...) se abrira a (self)
  // en el contrato de la epica que la use.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

// HSTS SOLO en produccion (en dev localhost va por HTTP). 2 anos.
// `devops` debe confirmar que todos los subdominios *.argos.mrtony.net van por
// HTTPS antes de confiar en includeSubDomains/preload.
if (isProduction) {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Salida autonoma para empaquetar en Docker con imagen minima (infra/web/Dockerfile).
  output: "standalone",
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Transpila los paquetes internos del monorepo.
  transpilePackages: ["@argos/core", "@argos/ui", "@argos/i18n"],
  // @argos/ui reexporta con sufijo ".js" (estilo NodeNext ESM). tsc y Vite
  // resuelven ".js"->".ts", pero el webpack de Next no lo hace por defecto, de
  // modo que al transpilar el paquete el build fallaba con "Module not found".
  // extensionAlias indica a webpack que pruebe ".ts"/".tsx" antes que ".js".
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.extensionAlias = {
      ...(config.resolve.extensionAlias || {}),
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    return config;
  },
};

export default nextConfig;
