import type { ReactNode } from "react";

export interface SheetProps {
  /** Visibilidad controlada. */
  visible: boolean;
  onClose?: () => void;
  /** Título del panel (ya traducido). */
  title?: string;
  children: ReactNode;
  /** Etiqueta accesible del diálogo (por defecto el `title`). */
  accessibilityLabel?: string;
  testID?: string;
}
