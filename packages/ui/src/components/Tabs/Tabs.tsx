"use client";
// Tabs segmentadas — web (DOM).
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { TabsProps } from "./Tabs.types.js";

export function Tabs({ items, value, onChange, accessibilityLabel, testID }: TabsProps) {
  const { colors, tokens } = useArgosTheme();
  const container: CSSProperties = {
    display: "flex",
    gap: 4,
    padding: 4,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: tokens.radii.xl,
  };
  return (
    <div role="tablist" aria-label={accessibilityLabel} style={container} data-testid={testID}>
      {items.map((item) => {
        const active = item.key === value;
        const style: CSSProperties = {
          flex: 1,
          minHeight: tokens.minTouchTarget,
          height: 44,
          border: "none",
          borderRadius: tokens.radii.lg,
          backgroundColor: active ? colors.accent : "transparent",
          color: active ? colors.onAccent : colors.textDim,
          fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
          fontWeight: Number(tokens.fontWeight.semibold),
          fontSize: tokens.fontSize.label,
          cursor: "pointer",
        };
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            style={style}
            onClick={() => onChange?.(item.key)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
