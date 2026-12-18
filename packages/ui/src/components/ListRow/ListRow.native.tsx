// ListRow — React Native.
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { ListRowProps } from "./ListRow.types.js";

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  divider = false,
  accessibilityLabel,
  testID,
}: ListRowProps) {
  const { colors, tokens } = useArgosTheme();
  const style: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: tokens.minTouchTarget,
    paddingVertical: 10,
    borderBottomWidth: divider ? 1 : 0,
    borderBottomColor: colors.border,
  };
  const body = (
    <>
      {leading ? <View>{leading}</View> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          maxFontSizeMultiplier={tokens.maxFontScale}
          style={{
            color: colors.text,
            fontWeight: "600",
            fontSize: 15,
            fontFamily: tokens.fontFamily.text,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            maxFontSizeMultiplier={tokens.maxFontScale}
            style={{ color: colors.textDim, fontSize: 13, fontFamily: tokens.fontFamily.text }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View>{trailing}</View> : null}
    </>
  );
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        onPress={onPress}
        style={style}
        testID={testID}
      >
        {body}
      </Pressable>
    );
  }
  return (
    <View accessibilityLabel={accessibilityLabel} style={style} testID={testID}>
      {body}
    </View>
  );
}
