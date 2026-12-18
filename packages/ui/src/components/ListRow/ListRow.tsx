"use client";
// ListRow — web (DOM).
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { ListRowProps } from "./ListRow.types.js";

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  divider = false,
  accessibilityLabel,
  testID,
}: ListRowProps) {
  const { colors, tokens } = useArgosTheme();
  const style: CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 12,
    minHeight: tokens.minTouchTarget,
    paddingBlock: 10,
    borderBottom: divider ? `1px solid ${colors.border}` : "none",
    cursor: onPress ? "pointer" : undefined,
    textAlign: "left",
    background: "none",
    border: "none",
    width: "100%",
  };
  const content = (
    <>
      {leading}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            color: colors.text,
            fontWeight: Number(tokens.fontWeight.semibold),
            fontSize: tokens.fontSize.body,
            fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              color: colors.textDim,
              fontSize: tokens.fontSize.label,
              fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
      {trailing}
    </>
  );
  if (onPress) {
    return (
      <button
        type="button"
        style={style}
        aria-label={accessibilityLabel ?? title}
        onClick={onPress}
        data-testid={testID}
      >
        {content}
      </button>
    );
  }
  return (
    <div style={style} aria-label={accessibilityLabel} data-testid={testID}>
      {content}
    </div>
  );
}
