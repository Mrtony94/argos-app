import type { ReactNode } from "react";

export interface ChipProps {
  /** Texto del chip, ya traducido. */
  label: string;
  /** Seleccionado (relleno de acento). */
  selected?: boolean;
  /** Deshabilitado. */
  disabled?: boolean;
  icon?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}
