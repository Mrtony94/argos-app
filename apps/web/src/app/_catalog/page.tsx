import type { Metadata } from "next";
import type { ReactElement } from "react";
import { CatalogClient } from "./catalog-client";

// Ruta oculta de revisión del design system (claro/oscuro). No indexada y sin
// enlazar desde ninguna navegación. La revisión principal es Storybook (devops).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function CatalogPage(): ReactElement {
  return <CatalogClient />;
}

// Marcador: evita que Next intente prerender estático del catálogo interactivo.
export const dynamic = "force-dynamic";
