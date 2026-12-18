"use client";
// Chip — web (DOM).
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import type { ChipProps } from "./Chip.types.js";

export function Chip({
  label,
  selected = false,
  disabled = false,
  icon,
  onPress,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const { colors, tokens } = useArgosTheme();
  const style: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    paddingInline: 14,
    paddingBlock: 6,
    borderRadius: tokens.radii.pill,
    backgroundColor: selected ? colors.accent : colors.surface2,
    color: selected ? colors.onAccent : colors.text,
    border: selected ? "none" : `1px solid ${colors.border}`,
    fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
    fontWeight: Number(tokens.fontWeight.semibold),
    fontSize: tokens.fontSize.label,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? DISABLED_OPACITY : 1,
  };
  return (
    <button
      type="button"
      role="button"
      aria-pressed={selected}
      aria-disabled={disabled}
      disabled={disabled}
      aria-label={accessibilityLabel ?? label}
      style={style}
      onClick={disabled ? undefined : onPress}
      data-testid={testID}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
