import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, Text, View, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import { DEFAULT_LOCALE } from "@argos/i18n";
import { ThemeProvider } from "@argos/ui";
import { CatalogScreen } from "./CatalogScreen.js";

// STUB de bootstrap (Etapa 0 · Cimientos). Sin textos literales de producto:
// la copia real sera clave de traduccion (@argos/i18n).
//
// Monta el design system (@argos/ui) via <ThemeProvider> y deja accesible la
// pantalla oculta de catalogo del DS detras de un toggle gated por `__DEV__`
// (no hay expo-router en esta app Expo clasica). El rotulo del toggle es
// herramienta de desarrollo, no copia de producto.
//
// TODO (fuentes de marca: Archivo + Schibsted Grotesk) — Etapa posterior.
// El DS cae a la familia del sistema hasta entonces; es decision abierta y no
// bloquea (ver docs/requests/mobile.md, seccion design-system §3).
export default function App() {
  const systemScheme = useColorScheme();
  const scheme = systemScheme === "dark" ? "dark" : "light";

  const [reducedMotion, setReducedMotion] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReducedMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      setReducedMotion(enabled);
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return (
    <ThemeProvider scheme={scheme} reducedMotion={reducedMotion}>
      {__DEV__ && showCatalog ? (
        <CatalogScreen onClose={() => setShowCatalog(false)} />
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text accessibilityLabel="argos-bootstrap">
            Argos · bootstrap ({DEFAULT_LOCALE})
          </Text>
          {__DEV__ ? (
            <Pressable
              onPress={() => setShowCatalog(true)}
              accessibilityRole="button"
              accessibilityLabel="dev-catalog-open"
              style={{ marginTop: 24, padding: 8 }}
            >
              <Text style={{ fontSize: 13, opacity: 0.6 }}>DS catalog (dev)</Text>
            </Pressable>
          ) : null}
          <StatusBar style="auto" />
        </View>
      )}
    </ThemeProvider>
  );
}
