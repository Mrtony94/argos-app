// Skeleton — React Native. Pulso con Animated (se desactiva con movimiento reducido).
import { useEffect, useRef } from "react";
import { Animated, type DimensionValue } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { SkeletonProps } from "./Skeleton.types.js";

export function Skeleton({
  width = "100%",
  height = 16,
  radius = "md",
  accessibilityLabel,
  testID,
}: SkeletonProps) {
  const { colors, tokens, reducedMotion } = useArgosTheme();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: tokens.motion.slow * 2,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: tokens.motion.slow * 2,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reducedMotion, tokens.motion.slow]);

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={{
        width: width as DimensionValue,
        height,
        borderRadius: tokens.radii[radius],
        backgroundColor: colors.surface2,
        opacity,
      }}
    />
  );
}
