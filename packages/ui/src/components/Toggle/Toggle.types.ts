export interface ToggleProps {
  /** Estado encendido/apagado. */
  value: boolean;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  /** Etiqueta accesible (obligatoria: el control no lleva texto propio). */
  accessibilityLabel: string;
  testID?: string;
}

export const TOGGLE = { trackW: 48, trackH: 28, thumb: 22, inset: 3 } as const;
