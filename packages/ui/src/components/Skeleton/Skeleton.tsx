"use client";
// Skeleton — web (DOM). Requiere `skeletonKeyframesCss` en la hoja global.
import type { CSSProperties } from "react";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { SKELETON_ANIMATION, type SkeletonProps } from "./Skeleton.types.js";

export function Skeleton({
  width = "100%",
  height = 16,
  radius = "md",
  accessibilityLabel,
  testID,
}: SkeletonProps) {
  const { colors, tokens, reducedMotion } = useArgosTheme();
  const style: CSSProperties = {
    width,
    height,
    borderRadius: tokens.radii[radius],
    backgroundColor: colors.surface2,
    animation: reducedMotion
      ? undefined
      : `${SKELETON_ANIMATION} ${tokens.motion.slow * 4}ms ease-in-out infinite`,
  };
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={accessibilityLabel}
      style={style}
      data-testid={testID}
    />
  );
}
