/** @type {import('next').NextConfig} */
const nextConfig = {
  // Salida autonoma para empaquetar en Docker con imagen minima (infra/web/Dockerfile).
  output: "standalone",
  reactStrictMode: true,
  // Transpila los paquetes internos del monorepo.
  transpilePackages: ["@argos/core", "@argos/ui", "@argos/i18n"],
};

export default nextConfig;
