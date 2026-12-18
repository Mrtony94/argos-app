// Chip — React Native.
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import type { ChipProps } from "./Chip.types.js";

export function Chip({
  label,
  selected = false,
  disabled = false,
  icon,
  onPress,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const { colors, tokens } = useArgosTheme();
  const style: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: tokens.radii.pill,
    backgroundColor: selected ? colors.accent : colors.surface2,
    borderColor: colors.border,
    borderWidth: selected ? 0 : 1,
    opacity: disabled ? DISABLED_OPACITY : 1,
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      style={style}
      testID={testID}
    >
      {icon ? <View>{icon}</View> : null}
      <Text
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={{
          color: selected ? colors.onAccent : colors.text,
          fontFamily: tokens.fontFamily.text,
          fontWeight: "600",
          fontSize: 13,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
