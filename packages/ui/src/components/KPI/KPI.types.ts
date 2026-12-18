export interface KPIProps {
  /** Valor principal (ya formateado y traducido). */
  value: string;
  /** Etiqueta descriptiva. */
  label: string;
  /** Sufijo pequeño junto al valor (p. ej. «/ 30 km»). */
  unit?: string;
  /** Color de acento para el punto indicador (token de color). */
  tone?: "accent" | "accent2" | "none";
  accessibilityLabel?: string;
  testID?: string;
}
