import { Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { DEFAULT_LOCALE } from "@argos/i18n";

// STUB de bootstrap (Etapa 0 · Cimientos). Sin textos literales de producto:
// la copia real sera clave de traduccion (@argos/i18n).
export default function App() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text accessibilityLabel="argos-bootstrap">Argos · bootstrap ({DEFAULT_LOCALE})</Text>
      <StatusBar style="auto" />
    </View>
  );
}
