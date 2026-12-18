// Input — React Native.
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import { INPUT_HEIGHT, type InputProps } from "./Input.types.js";

export function Input({
  value,
  onChangeText,
  label,
  placeholder,
  type = "text",
  disabled = false,
  error,
  accessibilityLabel,
  testID,
}: InputProps) {
  const { colors, tokens } = useArgosTheme();
  return (
    <View style={{ gap: 6, opacity: disabled ? DISABLED_OPACITY : 1 }}>
      {label ? (
        <Text
          maxFontSizeMultiplier={tokens.maxFontScale}
          style={{
            fontSize: 13,
            color: colors.textDim,
            fontWeight: "500",
            fontFamily: tokens.fontFamily.text,
          }}
        >
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        editable={!disabled}
        keyboardType={
          type === "email" ? "email-address" : type === "number" ? "numeric" : "default"
        }
        secureTextEntry={type === "password"}
        autoCapitalize={type === "email" ? "none" : "sentences"}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        maxFontSizeMultiplier={tokens.maxFontScale}
        testID={testID}
        style={[
          styles.field,
          {
            borderColor: error ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            color: colors.text,
            borderRadius: tokens.radii.xl,
            fontFamily: tokens.fontFamily.text,
          },
        ]}
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          style={{ fontSize: 12, color: colors.danger, fontFamily: tokens.fontFamily.text }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { height: INPUT_HEIGHT, borderWidth: 1, paddingHorizontal: 16, fontSize: 15 },
});
