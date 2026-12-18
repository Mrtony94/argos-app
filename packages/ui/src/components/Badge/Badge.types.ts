import type { BadgeVariant } from "../styleUtils.js";

export interface BadgeProps {
  /** Texto del badge, ya traducido. */
  label: string;
  /** Estado. Por defecto `"off"`. */
  variant?: BadgeVariant;
  /** Etiqueta accesible. Por defecto el `label`. */
  accessibilityLabel?: string;
  testID?: string;
}
