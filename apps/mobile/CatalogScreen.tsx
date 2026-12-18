import { Pressable, Text, View } from "react-native";
import { Catalog } from "@argos/ui";

// Pantalla OCULTA de catalogo del design system (@argos/ui).
//
// No esta enlazada en ninguna navegacion de producto: solo se alcanza desde el
// toggle gated por `__DEV__` de `App.tsx`. Es el criterio de «hecho» del DS en
// movil. Como `apps/mobile` es una app Expo clasica (sin expo-router), se monta
// a pantalla completa sobre el stub de bootstrap.
//
// Los rotulos de esta pantalla son herramienta de desarrollo (solo `__DEV__`),
// no copia de producto: por eso no son claves de traduccion (@argos/i18n).

export function CatalogScreen({ onClose }: { onClose: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="dev-catalog-close"
        style={{ paddingTop: 48, paddingHorizontal: 16, paddingBottom: 8 }}
      >
        <Text style={{ fontSize: 16 }}>{"\u2190 Volver (dev)"}</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <Catalog />
      </View>
    </View>
  );
}
