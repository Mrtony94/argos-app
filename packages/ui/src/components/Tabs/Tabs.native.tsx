// Tabs segmentadas — React Native.
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { TabsProps } from "./Tabs.types.js";

export function Tabs({ items, value, onChange, accessibilityLabel, testID }: TabsProps) {
  const { colors, tokens } = useArgosTheme();
  const container: ViewStyle = {
    flexDirection: "row",
    gap: 4,
    padding: 4,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: tokens.radii.xl,
  };
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={container}
      testID={testID}
    >
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(item.key)}
            style={{
              flex: 1,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: tokens.radii.lg,
              backgroundColor: active ? colors.accent : "transparent",
            }}
          >
            <Text
              maxFontSizeMultiplier={tokens.maxFontScale}
              style={{
                color: active ? colors.onAccent : colors.textDim,
                fontFamily: tokens.fontFamily.text,
                fontWeight: "600",
                fontSize: 13,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
