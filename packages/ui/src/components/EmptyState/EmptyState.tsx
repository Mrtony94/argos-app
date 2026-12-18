"use client";
// EmptyState — web (DOM).
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { Button } from "../Button/Button.js";
import type { EmptyStateProps } from "./EmptyState.types.js";

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  const { colors, tokens } = useArgosTheme();
  return (
    <div
      role="status"
      data-testid={testID}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        gap: 10,
        padding: 24,
      }}
    >
      {icon}
      <p
        style={{
          margin: 0,
          color: colors.text,
          fontFamily: `'${tokens.fontFamily.display}', sans-serif`,
          fontWeight: Number(tokens.fontWeight.bold),
          fontSize: tokens.fontSize.xl,
        }}
      >
        {title}
      </p>
      {description ? (
        <p
          style={{
            margin: 0,
            color: colors.textDim,
            fontSize: tokens.fontSize.label,
            fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
            maxWidth: 320,
          }}
        >
          {description}
        </p>
      ) : null}
      {actionLabel ? <Button label={actionLabel} variant="accent" onPress={onAction} /> : null}
    </div>
  );
}
