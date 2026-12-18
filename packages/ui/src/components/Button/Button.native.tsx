// Button — implementación React Native. Metro la prefiere sobre `Button.tsx`.
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { buttonColors, DISABLED_OPACITY } from "../styleUtils.js";
import { BUTTON_HEIGHT, type ButtonProps } from "./Button.types.js";

export function Button({
  label,
  variant = "accent",
  size = "md",
  disabled = false,
  fullWidth = false,
  icon,
  accessibilityLabel,
  testID,
  onPress,
}: ButtonProps) {
  const { colors, tokens, scheme } = useArgosTheme();
  const c = buttonColors(variant, colors, scheme);

  const style: ViewStyle = {
    height: BUTTON_HEIGHT[size],
    minHeight: tokens.minTouchTarget,
    alignSelf: fullWidth ? "stretch" : "flex-start",
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: tokens.radii[size === "lg" ? "2xl" : "xl"],
    backgroundColor: c.backgroundColor,
    borderColor: c.borderColor,
    borderWidth: c.borderWidth,
    opacity: disabled ? DISABLED_OPACITY : 1,
  };

  return (
    <Pressable
      style={style}
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
    >
      {icon ? <View>{icon}</View> : null}
      <Text
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={[styles.label, { color: c.color, fontFamily: tokens.fontFamily.text }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: "700", fontSize: 16 },
});
