// Sheet — React Native (bottom sheet). Es el componente pensado para móvil.
import { Modal, Pressable, Text, View } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { SheetProps } from "./Sheet.types.js";

export function Sheet({
  visible,
  onClose,
  title,
  children,
  accessibilityLabel,
  testID,
}: SheetProps) {
  const { colors, tokens } = useArgosTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      testID={testID}
    >
      <Pressable
        accessibilityLabel="Cerrar"
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
        onPress={onClose}
      />
      <View
        accessibilityViewIsModal
        accessibilityLabel={accessibilityLabel ?? title}
        style={{
          backgroundColor: colors.surface,
          borderTopLeftRadius: tokens.radii["3xl"],
          borderTopRightRadius: tokens.radii["3xl"],
          padding: 20,
          paddingBottom: 32,
          gap: 12,
        }}
      >
        <View
          style={{
            width: 40,
            height: 4,
            borderRadius: tokens.radii.pill,
            backgroundColor: colors.border,
            alignSelf: "center",
          }}
        />
        {title ? (
          <Text
            maxFontSizeMultiplier={tokens.maxFontScale}
            style={{
              color: colors.text,
              fontFamily: tokens.fontFamily.display,
              fontWeight: "700",
              fontSize: 19,
            }}
          >
            {title}
          </Text>
        ) : null}
        {children}
      </View>
    </Modal>
  );
}
