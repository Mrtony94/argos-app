// EmptyState — React Native.
import { Text, View } from "react-native";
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
    <View
      accessibilityRole="summary"
      testID={testID}
      style={{ alignItems: "center", gap: 10, padding: 24 }}
    >
      {icon ? <View>{icon}</View> : null}
      <Text
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={{
          color: colors.text,
          fontFamily: tokens.fontFamily.display,
          fontWeight: "700",
          fontSize: 19,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      {description ? (
        <Text
          maxFontSizeMultiplier={tokens.maxFontScale}
          style={{
            color: colors.textDim,
            fontSize: 13,
            fontFamily: tokens.fontFamily.text,
            textAlign: "center",
            maxWidth: 320,
          }}
        >
          {description}
        </Text>
      ) : null}
      {actionLabel ? <Button label={actionLabel} variant="accent" onPress={onAction} /> : null}
    </View>
  );
}
