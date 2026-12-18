"use client";
// Button — implementación web (DOM). Metro usa `Button.native.tsx`; tsc y webpack, este.
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { buttonColors, DISABLED_OPACITY } from "../styleUtils.js";
import { BUTTON_HEIGHT, type ButtonProps } from "./Button.types.js";

export function Button({
  label,
  variant = "accent",
  size = "md",
  disabled = false,
  fullWidth = false,
  icon,
  accessibilityLabel,
  testID,
  onPress,
}: ButtonProps) {
  const { colors, tokens, scheme } = useArgosTheme();
  const c = buttonColors(variant, colors, scheme);

  const style: CSSProperties = {
    height: BUTTON_HEIGHT[size],
    minHeight: tokens.minTouchTarget,
    minWidth: tokens.minTouchTarget,
    width: fullWidth ? "100%" : undefined,
    paddingInline: 20,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: tokens.radii[size === "lg" ? "2xl" : "xl"],
    backgroundColor: c.backgroundColor,
    color: c.color,
    border: c.borderWidth ? `${c.borderWidth}px solid ${c.borderColor}` : "none",
    fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
    fontWeight: Number(tokens.fontWeight.bold),
    fontSize: tokens.fontSize.base,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? DISABLED_OPACITY : 1,
  };

  return (
    <button
      type="button"
      style={style}
      disabled={disabled}
      aria-disabled={disabled}
      aria-label={accessibilityLabel ?? label}
      data-testid={testID}
      onClick={disabled ? undefined : onPress}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
