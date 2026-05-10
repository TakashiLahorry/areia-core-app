import type {
  CrudColumnSchema,
  CrudTableAction,
} from "@/components/crud/crud-table.types";
import type { Product } from "@/types/product";
import { formatBRL } from "@/lib/format";

export const productTableSchema: CrudColumnSchema<Product>[] = [
  {
    id: "name",
    header: "Produto",
    sortable: true,
    format: "strong",
    access: (p) => p.name,
  },
  {
    id: "category",
    header: "Categoria",
    sortable: true,
    format: "plain",
    access: (p) => p.category?.name || "—",
  },
  {
    id: "price",
    header: "Preço",
    sortable: true,
    align: "right",
    format: "tabular",
    access: (p) => formatBRL(p.price),
  },
  {
    id: "stock",
    header: "Estoque",
    sortable: true,
    align: "right",
    format: "tabular",
    access: (p) => String(p.stock),
  },
  {
    id: "variants",
    header: "Variantes",
    sortable: true,
    align: "right",
    format: "tabular",
    access: (p) => String(p.variants?.length ?? 0),
  },
  {
    id: "status",
    header: "Status",
    sortable: true,
    format: "plain",
    access: (p) => (p.active ? "Ativo" : "Rascunho"),
  },
];

export function productTableActions(
  onEdit: (id: string) => void,
  onVariants: (id: string) => void,
  onDelete: (id: string) => void,
): (row: Product) => CrudTableAction<Product>[] {
  return (row) => [
    { label: "Editar", onClick: () => onEdit(row.id) },
    {
      label: "Gerenciar variantes",
      onClick: () => onVariants(row.id),
    },
    {
      label: "Excluir",
      destructive: true,
      onClick: () => onDelete(row.id),
    },
  ];
}
