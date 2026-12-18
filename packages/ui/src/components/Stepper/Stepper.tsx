"use client";
// Stepper (+/−) — web (DOM).
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import { applyStep, type StepperProps } from "./Stepper.types.js";

export function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  disabled = false,
  accessibilityLabel,
  testID,
}: StepperProps) {
  const { colors, tokens } = useArgosTheme();
  const atMin = value <= min;
  const atMax = value >= max;

  const btn = (isDisabled: boolean): CSSProperties => ({
    width: tokens.minTouchTarget,
    height: tokens.minTouchTarget,
    border: `1px solid ${colors.border}`,
    borderRadius: tokens.radii.lg,
    backgroundColor: colors.surface2,
    color: colors.text,
    fontSize: tokens.fontSize.xl,
    fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
    cursor: isDisabled ? "not-allowed" : "pointer",
    opacity: isDisabled ? DISABLED_OPACITY : 1,
  });

  const change = (delta: number) => onChange?.(applyStep(value, delta, min, max));

  return (
    <div
      role="group"
      aria-label={accessibilityLabel}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        opacity: disabled ? DISABLED_OPACITY : 1,
      }}
      data-testid={testID}
    >
      <button
        type="button"
        aria-label="−"
        style={btn(disabled || atMin)}
        disabled={disabled || atMin}
        onClick={() => change(-step)}
      >
        −
      </button>
      <span
        aria-live="polite"
        style={{
          minWidth: 24,
          textAlign: "center",
          color: colors.text,
          fontWeight: Number(tokens.fontWeight.bold),
          fontFamily: `'${tokens.fontFamily.display}', sans-serif`,
        }}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="+"
        style={btn(disabled || atMax)}
        disabled={disabled || atMax}
        onClick={() => change(step)}
      >
        +
      </button>
    </div>
  );
}
