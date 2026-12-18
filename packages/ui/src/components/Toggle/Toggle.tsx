"use client";
// Toggle — web (DOM).
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import { TOGGLE, type ToggleProps } from "./Toggle.types.js";

export function Toggle({
  value,
  onChange,
  disabled = false,
  accessibilityLabel,
  testID,
}: ToggleProps) {
  const { colors, tokens, reducedMotion } = useArgosTheme();
  const track: CSSProperties = {
    position: "relative",
    width: TOGGLE.trackW,
    height: TOGGLE.trackH,
    border: "none",
    borderRadius: tokens.radii.pill,
    backgroundColor: value ? colors.accent : colors.trackOff,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? DISABLED_OPACITY : 1,
    padding: 0,
  };
  const thumb: CSSProperties = {
    position: "absolute",
    top: TOGGLE.inset,
    left: value ? TOGGLE.trackW - TOGGLE.thumb - TOGGLE.inset : TOGGLE.inset,
    width: TOGGLE.thumb,
    height: TOGGLE.thumb,
    borderRadius: "50%",
    backgroundColor: colors.thumb,
    transition: reducedMotion ? "none" : `left ${tokens.motion.fast}ms ease`,
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-disabled={disabled}
      aria-label={accessibilityLabel}
      disabled={disabled}
      style={track}
      onClick={disabled ? undefined : () => onChange?.(!value)}
      data-testid={testID}
    >
      <span style={thumb} />
    </button>
  );
}
