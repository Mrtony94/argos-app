"use client";
// Input — web (DOM).
import { useId, type CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import { INPUT_HEIGHT, type InputProps } from "./Input.types.js";

export function Input({
  value,
  onChangeText,
  label,
  placeholder,
  type = "text",
  disabled = false,
  error,
  accessibilityLabel,
  testID,
}: InputProps) {
  const { colors, tokens } = useArgosTheme();
  const id = useId();
  const errorId = `${id}-error`;
  const field: CSSProperties = {
    height: INPUT_HEIGHT,
    borderRadius: tokens.radii.xl,
    border: `1px solid ${error ? colors.danger : colors.border}`,
    backgroundColor: colors.surface,
    color: colors.text,
    padding: "0 16px",
    fontSize: tokens.fontSize.body,
    fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
    width: "100%",
    boxSizing: "border-box",
    opacity: disabled ? DISABLED_OPACITY : 1,
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {label ? (
        <label
          htmlFor={id}
          style={{
            fontSize: tokens.fontSize.label,
            color: colors.textDim,
            fontWeight: Number(tokens.fontWeight.medium),
          }}
        >
          {label}
        </label>
      ) : null}
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={accessibilityLabel ?? label}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChangeText?.(e.target.value)}
        style={field}
        data-testid={testID}
      />
      {error ? (
        <span
          id={errorId}
          role="alert"
          style={{ fontSize: tokens.fontSize.small, color: colors.danger }}
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}
