export type InputType = "text" | "email" | "password" | "number";

export interface InputProps {
  /** Valor controlado. */
  value: string;
  onChangeText?: (value: string) => void;
  /** Etiqueta visible (ya traducida). Asociada al campo. */
  label?: string;
  placeholder?: string;
  type?: InputType;
  disabled?: boolean;
  /** Mensaje de error (ya traducido). Marca el campo como inválido. */
  error?: string;
  /** Etiqueta accesible si no hay `label` visible. */
  accessibilityLabel?: string;
  testID?: string;
}

export const INPUT_HEIGHT = 52;
