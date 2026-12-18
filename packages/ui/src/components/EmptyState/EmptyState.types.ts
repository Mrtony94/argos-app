import type { ReactNode } from "react";

export interface EmptyStateProps {
  /** Título (ya traducido). */
  title: string;
  /** Descripción opcional (ya traducida). */
  description?: string;
  /** Icono/ilustración opcional. */
  icon?: ReactNode;
  /** Texto del botón de acción (ya traducido). */
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}
