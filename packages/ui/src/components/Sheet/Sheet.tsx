"use client";
// Sheet — alternativa web (diálogo anclado abajo). El Sheet es un componente de móvil;
// en web se muestra como diálogo modal inferior para no romper la importación.
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { SheetProps } from "./Sheet.types.js";

export function Sheet({
  visible,
  onClose,
  title,
  children,
  accessibilityLabel,
  testID,
}: SheetProps) {
  const { colors, tokens } = useArgosTheme();
  if (!visible) return null;
  const backdrop: CSSProperties = {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    zIndex: 1000,
  };
  const panel: CSSProperties = {
    width: "100%",
    maxWidth: 480,
    backgroundColor: colors.surface,
    borderTopLeftRadius: tokens.radii["3xl"],
    borderTopRightRadius: tokens.radii["3xl"],
    padding: 20,
    paddingBottom: 32,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  };
  return (
    <div style={backdrop} onClick={onClose} data-testid={testID}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={accessibilityLabel ?? title}
        style={panel}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            width: 40,
            height: 4,
            borderRadius: tokens.radii.pill,
            backgroundColor: colors.border,
            alignSelf: "center",
          }}
        />
        {title ? (
          <p
            style={{
              margin: 0,
              color: colors.text,
              fontFamily: `'${tokens.fontFamily.display}', sans-serif`,
              fontWeight: Number(tokens.fontWeight.bold),
              fontSize: tokens.fontSize.xl,
            }}
          >
            {title}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  );
}
