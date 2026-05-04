import type { ReactNode } from "react";

/**
 * Tipos puros do CRUD table — use em arquivos `.schema.ts` (sem JSX).
 * Estilos e markup ficam em `CrudDataTable`.
 */

/** Valor esperado quando `format` é `promo`. */
export type PromoCellValue = {
  isPromo: boolean;
  discount: number;
};

export type CrudColumnFormat = "plain" | "strong" | "promo" | "mutedId" | "custom";

export type CrudColumnSchema<T> = {
  id: string;
  header: string;
  sortable?: boolean;
  format: CrudColumnFormat;
  access: (row: T) => unknown;
  /** Required when format === "custom". Receives the row and returns the cell node. */
  render?: (row: T) => ReactNode;
};

export type CrudTableAction<T> = {
  label: string;
  onClick: (row: T) => void;
  destructive?: boolean;
};

export type CrudDataTableProps<T> = {
  data: T[];
  schema: CrudColumnSchema<T>[];
  getRowId: (row: T) => string;
  getActions?: (row: T) => CrudTableAction<T>[];
  emptyMessage?: string;
  loadingMessage?: string;
  isLoading?: boolean;
};
