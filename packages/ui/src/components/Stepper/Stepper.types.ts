export interface StepperProps {
  value: number;
  onChange?: (value: number) => void;
  /** Mínimo (incl.). Por defecto 0. */
  min?: number;
  /** Máximo (incl.). Por defecto `Number.MAX_SAFE_INTEGER`. */
  max?: number;
  /** Incremento. Por defecto 1. */
  step?: number;
  disabled?: boolean;
  /** Etiqueta accesible del control (p. ej. «Repeticiones»). */
  accessibilityLabel: string;
  testID?: string;
}

/** Aplica un paso y acota al rango [min, max]. Pura y testeable. */
export function applyStep(value: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + delta));
}
