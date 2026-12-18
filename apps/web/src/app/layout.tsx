import type { ReactNode } from "react";
import { DEFAULT_LOCALE } from "@argos/i18n";

// STUB de bootstrap (Etapa 0 · Cimientos). La web real la construyen `web-*` y `design-system`.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={DEFAULT_LOCALE}>
      <body>{children}</body>
    </html>
  );
}
