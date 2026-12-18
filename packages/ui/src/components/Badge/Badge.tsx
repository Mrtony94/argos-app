"use client";
// Badge — web (DOM).
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { badgeColors } from "../styleUtils.js";
import type { BadgeProps } from "./Badge.types.js";

export function Badge({ label, variant = "off", accessibilityLabel, testID }: BadgeProps) {
  const { colors, tokens } = useArgosTheme();
  const c = badgeColors(variant, colors);
  const style: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    paddingInline: 10,
    paddingBlock: 4,
    borderRadius: tokens.radii.pill,
    backgroundColor: c.backgroundColor,
    color: c.color,
    border: c.borderWidth ? `${c.borderWidth}px solid ${c.borderColor}` : "none",
    fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
    fontSize: tokens.fontSize.small,
    fontWeight: Number(tokens.fontWeight.semibold),
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  };
  return (
    <span style={style} role="status" aria-label={accessibilityLabel ?? label} data-testid={testID}>
      {label}
    </span>
  );
}
