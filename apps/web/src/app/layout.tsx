import type { ReactElement, ReactNode } from "react";
import { headers } from "next/headers";
import { DEFAULT_LOCALE } from "@argos/i18n";
import { googleFontsHref, rootCssText } from "@argos/ui";
import { Providers } from "./providers";

// STUB de bootstrap (Etapa 0 · Cimientos). Monta el design system @argos/ui:
// fuentes de marca, variables CSS del tema y proveedor de tema (cliente).
export default async function RootLayout({ children }: { children: ReactNode }): Promise<ReactElement> {
  // El nonce por peticion lo inyecta el middleware en la cabecera `x-nonce`
  // (spec §1.2). Lo lee el <style> en linea para cumplir `style-src 'nonce-{N}'`.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang={DEFAULT_LOCALE}>
      <head>
        {/* FIXME(design-system): fuente externa (Google Fonts) incumple la CSP
            estricta (style-src/font-src 'self'; §1.1 exige fuentes self-host).
            Peticion en docs/requests/design-system.md. En Report-Only solo avisa. */}
        <link rel="stylesheet" href={googleFontsHref} />
        {/* Variables CSS del design system, inyectadas una sola vez (con nonce). */}
        <style nonce={nonce} dangerouslySetInnerHTML={{ __html: rootCssText() }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
