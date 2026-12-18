// Toggle — React Native.
import { Pressable, View, type ViewStyle } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import { DISABLED_OPACITY } from "../styleUtils.js";
import { TOGGLE, type ToggleProps } from "./Toggle.types.js";

export function Toggle({
  value,
  onChange,
  disabled = false,
  accessibilityLabel,
  testID,
}: ToggleProps) {
  const { colors, tokens } = useArgosTheme();
  const track: ViewStyle = {
    width: TOGGLE.trackW,
    height: TOGGLE.trackH,
    borderRadius: tokens.radii.pill,
    backgroundColor: value ? colors.accent : colors.trackOff,
    opacity: disabled ? DISABLED_OPACITY : 1,
    justifyContent: "center",
  };
  const thumb: ViewStyle = {
    position: "absolute",
    top: TOGGLE.inset,
    left: value ? TOGGLE.trackW - TOGGLE.thumb - TOGGLE.inset : TOGGLE.inset,
    width: TOGGLE.thumb,
    height: TOGGLE.thumb,
    borderRadius: TOGGLE.thumb / 2,
    backgroundColor: colors.thumb,
  };
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={disabled ? undefined : () => onChange?.(!value)}
      style={track}
      testID={testID}
    >
      <View style={thumb} />
    </Pressable>
  );
}
