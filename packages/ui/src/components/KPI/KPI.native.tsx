// KPI — React Native.
import { Text, View } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { KPIProps } from "./KPI.types.js";

export function KPI({ value, label, unit, tone = "none", accessibilityLabel, testID }: KPIProps) {
  const { colors, tokens } = useArgosTheme();
  const dot = tone === "accent" ? colors.accent : tone === "accent2" ? colors.accent2 : null;
  return (
    <View accessibilityLabel={accessibilityLabel ?? `${value} ${label}`} testID={testID}>
      <Text
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={{
          fontFamily: tokens.fontFamily.display,
          fontWeight: "800",
          fontSize: 24,
          color: colors.text,
        }}
      >
        {value}
        {unit ? (
          <Text style={{ fontSize: 13, color: colors.textDim, fontWeight: "600" }}> {unit}</Text>
        ) : null}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 }}>
        {dot ? (
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
        ) : null}
        <Text
          maxFontSizeMultiplier={tokens.maxFontScale}
          style={{ fontSize: 12, color: colors.textDim, fontFamily: tokens.fontFamily.text }}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}
