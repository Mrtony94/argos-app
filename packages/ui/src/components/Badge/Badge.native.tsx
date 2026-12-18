// Badge — React Native.
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { badgeColors } from "../styleUtils.js";
import type { BadgeProps } from "./Badge.types.js";

export function Badge({ label, variant = "off", accessibilityLabel, testID }: BadgeProps) {
  const { colors, tokens } = useArgosTheme();
  const c = badgeColors(variant, colors);
  const style: ViewStyle = {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tokens.radii.pill,
    backgroundColor: c.backgroundColor,
    borderColor: c.borderColor,
    borderWidth: c.borderWidth,
  };
  return (
    <View
      style={style}
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
    >
      <Text
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={[styles.label, { color: c.color, fontFamily: tokens.fontFamily.text }]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "600", lineHeight: 15 },
});
