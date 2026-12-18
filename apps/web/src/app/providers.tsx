"use client";

// Wrapper cliente del tema del design system (@argos/ui).
//
// `layout.tsx` es un Server Component y `ThemeProvider` usa hooks/estado, así que el
// puente cliente/servidor vive aquí. Resuelve el esquema desde `prefers-color-scheme`
// + la preferencia guardada del usuario, mantiene la clase `.dark` del <html>
// sincronizada y deriva `reducedMotion` de `prefers-reduced-motion`.

import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import { ThemeProvider, type ColorScheme } from "@argos/ui";

const STORAGE_KEY = "argos-color-scheme";

/** Lee la preferencia explícita guardada por el usuario, si la hay. */
function readStoredScheme(): ColorScheme | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

/** Esquema efectivo: preferencia guardada, si no, la del sistema. */
function resolveScheme(): ColorScheme {
  const stored = readStoredScheme();
  if (stored) return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function Providers({ children }: { children: ReactNode }): ReactElement {
  // Inicio determinista en servidor y primer render de cliente: "light".
  // El esquema real del sistema/usuario se aplica tras el montaje (ver efecto).
  const [scheme, setScheme] = useState<ColorScheme>("light");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setScheme(resolveScheme());

    const schemeMql = window.matchMedia("(prefers-color-scheme: dark)");
    const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");

    setReducedMotion(motionMql.matches);

    // Si no hay preferencia explícita guardada, seguimos al sistema.
    const onSchemeChange = () => {
      if (!readStoredScheme()) setScheme(schemeMql.matches ? "dark" : "light");
    };
    const onMotionChange = () => setReducedMotion(motionMql.matches);

    schemeMql.addEventListener("change", onSchemeChange);
    motionMql.addEventListener("change", onMotionChange);
    return () => {
      schemeMql.removeEventListener("change", onSchemeChange);
      motionMql.removeEventListener("change", onMotionChange);
    };
  }, []);

  // Mantener la clase `.dark` del <html> sincronizada con el esquema activo:
  // las variables CSS de @argos/ui (`rootCssText`) cuelgan de `:root.dark`.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", scheme === "dark");
    root.classList.toggle("light", scheme === "light");
  }, [scheme]);

  return (
    <ThemeProvider scheme={scheme} reducedMotion={reducedMotion}>
      {children}
    </ThemeProvider>
  );
}
