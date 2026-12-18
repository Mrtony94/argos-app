/** @type {import('next').NextConfig} */
const nextConfig = {
  // Salida autonoma para empaquetar en Docker con imagen minima (infra/web/Dockerfile).
  output: "standalone",
  reactStrictMode: true,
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
