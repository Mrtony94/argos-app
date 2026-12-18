"use client";
// Table — web (DOM). Componente pensado para paneles (web). En móvil hay una
// alternativa apilada en `Table.native.tsx`.
import { useArgosTheme } from "../../theme/ThemeProvider.js";
import type { TableProps } from "./Table.types.js";

export function Table({ caption, columns, rows, testID }: TableProps) {
  const { colors, tokens } = useArgosTheme();
  const cellBase = {
    padding: "10px 12px",
    fontFamily: `'${tokens.fontFamily.text}', sans-serif`,
    fontSize: tokens.fontSize.label,
  } as const;
  return (
    <table
      data-testid={testID}
      style={{
        width: "100%",
        borderCollapse: "collapse",
        backgroundColor: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: tokens.radii["2xl"],
        overflow: "hidden",
      }}
    >
      <caption
        style={{
          captionSide: "top",
          textAlign: "left",
          color: colors.textDim,
          fontSize: tokens.fontSize.small,
          padding: "0 0 8px 0",
        }}
      >
        {caption}
      </caption>
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              scope="col"
              style={{
                ...cellBase,
                width: col.width,
                textAlign: col.align ?? "left",
                color: colors.textDim,
                fontWeight: Number(tokens.fontWeight.semibold),
                borderBottom: `1px solid ${colors.border}`,
                backgroundColor: colors.surface2,
              }}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            {columns.map((col) => (
              <td
                key={col.key}
                style={{
                  ...cellBase,
                  textAlign: col.align ?? "left",
                  color: colors.text,
                  borderBottom: `1px solid ${colors.border}`,
                }}
              >
                {row.cells[col.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
