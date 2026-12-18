"use client";
// KPI — web (DOM).
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { KPIProps } from "./KPI.types.js";

export function KPI({ value, label, unit, tone = "none", accessibilityLabel, testID }: KPIProps) {
  const { colors, tokens } = useArgosTheme();
  const dot = tone === "accent" ? colors.accent : tone === "accent2" ? colors.accent2 : null;
  return (
    <div aria-label={accessibilityLabel ?? `${value} ${label}`} data-testid={testID}>
      <p
        style={{
          margin: 0,
          fontFamily: `'${tokens.fontFamily.display}', sans-serif`,
          fontWeight: Number(tokens.fontWeight.extrabold),
          fontSize: tokens.fontSize["2xl"],
          lineHeight: 1,
          color: colors.text,
        }}
      >
        {value}
        {unit ? (
          <span
            style={{
              fontSize: tokens.fontSize.label,
              color: colors.textDim,
              fontWeight: Number(tokens.fontWeight.semibold),
            }}
          >
            {" "}
            {unit}
          </span>
        ) : null}
      </p>
      <p
        style={{
          margin: "3px 0 0 0",
          fontSize: tokens.fontSize.small,
          color: colors.textDim,
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
        }}
      >
        {dot ? (
          <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: dot }} />
        ) : null}
        {label}
      </p>
    </div>
  );
}
