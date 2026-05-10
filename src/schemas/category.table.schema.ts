import type {
  CrudColumnSchema,
  CrudTableAction,
} from "@/components/crud/crud-table.types";
import type { Category } from "@/types/category";

export const categoryTableSchema: CrudColumnSchema<Category>[] = [
  {
    id: "name",
    header: "Categoria",
    sortable: true,
    format: "strong",
    access: (c) => c.name,
  },
  {
    id: "promo",
    header: "Promoção",
    sortable: true,
    align: "center",
    format: "promo",
    access: (c) => ({
      isPromo: c.isPromo,
      discount: c.promoDiscount,
    }),
  },
  {
    id: "createAt",
    header: "Criado Em",
    sortable: true,
    align: "right",
    format: "tabular",
    access: (c) => new Date(c.createdAt).toLocaleDateString(),
  },
];

export function categoryTableActions(
  onEdit: (id: string) => void,
  onDelete: (row: string) => void,
): (row: Category) => CrudTableAction<Category>[] {
  return (row) => [
    { label: "Editar", onClick: () => onEdit(row.id) },
    {
      label: "Excluir",
      destructive: true,
      onClick: () => onDelete(row.id),
    },
  ];
}
