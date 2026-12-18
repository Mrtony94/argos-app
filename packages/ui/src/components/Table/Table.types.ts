import type { ReactNode } from "react";

export interface TableColumn {
  key: string;
  /** Cabecera (ya traducida). */
  header: string;
  align?: "left" | "right" | "center";
  width?: number | string;
}

export interface TableRow {
  id: string;
  cells: Record<string, ReactNode>;
}

export interface TableProps {
  /** Descripción accesible de la tabla (ya traducida). */
  caption: string;
  columns: TableColumn[];
  rows: TableRow[];
  testID?: string;
}
