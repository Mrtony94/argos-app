"use client";
// Card / DarkCard — web (DOM).
import type { CSSProperties } from "react";
import { darkColors } from "../../tokens.js";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { CardProps } from "./Card.types.js";

function baseStyle(
  bg: string,
  border: string,
  radiusPx: number,
  padding: number,
  pressable: boolean,
): CSSProperties {
  return {
    backgroundColor: bg,
    border: `1px solid ${border}`,
    borderRadius: radiusPx,
    padding,
    boxSizing: "border-box",
    cursor: pressable ? "pointer" : undefined,
  };
}

export function Card({ children, padding = "xl", onPress, accessibilityLabel, testID }: CardProps) {
  const { colors, tokens } = useArgosTheme();
  const style = baseStyle(
    colors.surface,
    colors.border,
    tokens.radii["2xl"],
    tokens.space[padding],
    !!onPress,
  );
  return (
    <div
      style={style}
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={accessibilityLabel}
      onClick={onPress}
      data-testid={testID}
    >
      {children}
    </div>
  );
}

/** Tarjeta siempre oscura (paneles «hero»), independiente del esquema. */
export function DarkCard({
  children,
  padding = "xl",
  onPress,
  accessibilityLabel,
  testID,
}: CardProps) {
  const { tokens } = useArgosTheme();
  const style: CSSProperties = {
    ...baseStyle(
      darkColors.surface,
      darkColors.border,
      tokens.radii["2xl"],
      tokens.space[padding],
      !!onPress,
    ),
    color: darkColors.text,
  };
  return (
    <div
      style={style}
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={accessibilityLabel}
      onClick={onPress}
      data-testid={testID}
    >
      {children}
    </div>
  );
}
