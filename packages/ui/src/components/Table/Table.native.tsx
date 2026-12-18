// Table — alternativa React Native. La tabla es un componente de panel (web); en móvil
// se muestra apilada (cabecera + valor por fila) para conservar legibilidad.
import { Text, View } from "react-native";
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { TableProps } from "./Table.types.js";

export function Table({ caption, columns, rows, testID }: TableProps) {
  const { colors, tokens } = useArgosTheme();
  return (
    <View accessibilityLabel={caption} testID={testID} style={{ gap: 8 }}>
      {rows.map((row) => (
        <View
          key={row.id}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: tokens.radii.xl,
            padding: 12,
            gap: 6,
          }}
        >
          {columns.map((col) => (
            <View
              key={col.key}
              style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}
            >
              <Text
                maxFontSizeMultiplier={tokens.maxFontScale}
                style={{ color: colors.textDim, fontSize: 13, fontFamily: tokens.fontFamily.text }}
              >
                {col.header}
              </Text>
              <Text
                maxFontSizeMultiplier={tokens.maxFontScale}
                style={{
                  color: colors.text,
                  fontSize: 13,
                  fontFamily: tokens.fontFamily.text,
                  flexShrink: 1,
                  textAlign: "right",
                }}
              >
                {typeof row.cells[col.key] === "string" || typeof row.cells[col.key] === "number"
                  ? (row.cells[col.key] as string | number)
                  : ""}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
