import type { ReactNode } from "react";
import type { SpaceToken } from "../../tokens.js";

export interface CardProps {
  children: ReactNode;
  /** Relleno interior (token de espaciado). Por defecto `"xl"` (16 pt). */
  padding?: SpaceToken;
  /** Si se pasa, la tarjeta es pulsable (rol `button`). */
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}
