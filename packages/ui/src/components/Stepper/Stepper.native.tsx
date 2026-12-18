// Stepper (+/−) — React Native.
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import { applyStep, type StepperProps } from "./Stepper.types.js";

export function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  disabled = false,
  accessibilityLabel,
  testID,
}: StepperProps) {
  const { colors, tokens } = useArgosTheme();
  const atMin = value <= min;
  const atMax = value >= max;

  const btnStyle = (isDisabled: boolean): ViewStyle => ({
    width: tokens.minTouchTarget,
    height: tokens.minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: tokens.radii.lg,
    backgroundColor: colors.surface2,
    opacity: isDisabled ? DISABLED_OPACITY : 1,
  });

  const change = (delta: number) => onChange?.(applyStep(value, delta, min, max));

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ now: value, min, max }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        opacity: disabled ? DISABLED_OPACITY : 1,
      }}
      testID={testID}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="−"
        disabled={disabled || atMin}
        onPress={() => change(-step)}
        style={btnStyle(disabled || atMin)}
      >
        <Text style={{ color: colors.text, fontSize: 19, fontFamily: tokens.fontFamily.text }}>
          −
        </Text>
      </Pressable>
      <Text
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={{
          minWidth: 24,
          textAlign: "center",
          color: colors.text,
          fontWeight: "700",
          fontFamily: tokens.fontFamily.display,
        }}
      >
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="+"
        disabled={disabled || atMax}
        onPress={() => change(step)}
        style={btnStyle(disabled || atMax)}
      >
        <Text style={{ color: colors.text, fontSize: 19, fontFamily: tokens.fontFamily.text }}>
          +
        </Text>
      </Pressable>
    </View>
  );
}
