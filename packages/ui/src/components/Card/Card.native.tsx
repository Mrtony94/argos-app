// Card / DarkCard — React Native.
import { Pressable, View, type ViewStyle } from "react-native";
import { darkColors } from "../../tokens.js";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { CardProps } from "./Card.types.js";

function useCardStyle(bg: string, border: string, padding: number): ViewStyle {
  const { tokens } = useArgosTheme();
  return {
    backgroundColor: bg,
    borderColor: border,
    borderWidth: 1,
    borderRadius: tokens.radii["2xl"],
    padding,
  };
}

export function Card({ children, padding = "xl", onPress, accessibilityLabel, testID }: CardProps) {
  const { colors, tokens } = useArgosTheme();
  const style = useCardStyle(colors.surface, colors.border, tokens.space[padding]);
  if (onPress) {
    return (
      <Pressable
        style={style}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={style} accessibilityLabel={accessibilityLabel} testID={testID}>
      {children}
    </View>
  );
}

export function DarkCard({
  children,
  padding = "xl",
  onPress,
  accessibilityLabel,
  testID,
}: CardProps) {
  const { tokens } = useArgosTheme();
  const style = useCardStyle(darkColors.surface, darkColors.border, tokens.space[padding]);
  if (onPress) {
    return (
      <Pressable
        style={style}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={style} accessibilityLabel={accessibilityLabel} testID={testID}>
      {children}
    </View>
  );
}
