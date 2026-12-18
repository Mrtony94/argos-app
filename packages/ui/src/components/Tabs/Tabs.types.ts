export interface TabItem {
  /** Clave estable del segmento. */
  key: string;
  /** Texto visible, ya traducido. */
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  /** Clave del segmento activo. */
  value: string;
  onChange?: (key: string) => void;
  accessibilityLabel?: string;
  testID?: string;
}
