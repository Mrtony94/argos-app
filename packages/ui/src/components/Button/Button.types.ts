import type { ReactNode } from "react";
import type { ButtonVariant } from "../styleUtils.js";

export interface ButtonProps {
  /** Texto del botón. Debe venir ya traducido (clave resuelta en la app). */
  label: string;
  /** Variante visual. Por defecto `"accent"`. */
  variant?: ButtonVariant;
  /** Tamaño. `md` = 52 pt, `lg` = 56 pt. Por defecto `md`. */
  size?: "md" | "lg";
  /** Deshabilitado: sin interacción, opacidad reducida y `aria-disabled`. */
  disabled?: boolean;
  /** Ocupa todo el ancho disponible. */
  fullWidth?: boolean;
  /** Icono opcional a la izquierda del texto. */
  icon?: ReactNode;
  /** Etiqueta accesible. Por defecto el `label`. */
  accessibilityLabel?: string;
  /** Identificador para pruebas. */
  testID?: string;
  onPress?: (() => void) | undefined;
}

export const BUTTON_HEIGHT = { md: 52, lg: 56 } as const;
