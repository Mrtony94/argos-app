import type { ReactNode } from "react";

export interface ListRowProps {
  /** Título de la fila (ya traducido). */
  title: string;
  /** Texto secundario opcional. */
  subtitle?: string;
  /** Contenido a la izquierda (avatar, icono). */
  leading?: ReactNode;
  /** Contenido a la derecha (chevron, badge, toggle). */
  trailing?: ReactNode;
  /** Si se pasa, la fila es pulsable. */
  onPress?: () => void;
  /** Dibuja un separador inferior. */
  divider?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}
