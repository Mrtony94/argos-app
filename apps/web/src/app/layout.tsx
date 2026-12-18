import type { ReactElement, ReactNode } from "react";
import { DEFAULT_LOCALE } from "@argos/i18n";
import { googleFontsHref, rootCssText } from "@argos/ui";
import { Providers } from "./providers";

// STUB de bootstrap (Etapa 0 · Cimientos). Monta el design system @argos/ui:
// fuentes de marca, variables CSS del tema y proveedor de tema (cliente).
export default function RootLayout({ children }: { children: ReactNode }): ReactElement {
  return (
    <html lang={DEFAULT_LOCALE}>
      <head>
        <link rel="stylesheet" href={googleFontsHref} />
        {/* Variables CSS del design system, inyectadas una sola vez. */}
        <style dangerouslySetInnerHTML={{ __html: rootCssText() }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
