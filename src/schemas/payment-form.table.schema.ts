import type {
  CrudColumnSchema,
  CrudTableAction,
} from "@/components/crud/crud-table.types";
import type { PaymentForm } from "@/types/payment-form";

const paymentTypeLabel: Record<string, string> = {
  a_vista: "A vista",
  cartao: "Cartão",
  pix: "Pix",
  dinheiro: "Dinheiro",
  transferencia: "Transferência",
  boleto: "Boleto",
  crediario: "Crediário",
  outros: "Outros",
};

export const paymentFormTableSchema: CrudColumnSchema<PaymentForm>[] = [
  {
    id: "name",
    header: "Nome",
    sortable: true,
    format: "strong",
    access: (pf) => pf.name,
  },
  {
    id: "type",
    header: "Tipo",
    sortable: true,
    format: "mutedId",
    access: (pf) => paymentTypeLabel[pf.type] ?? pf.type,
  },
  {
    id: "isActive",
    header: "Ativa",
    sortable: true,
    format: "mutedId",
    access: (pf) => (pf.isActive ? "Sim" : "Não"),
  },
  {
    id: "createdAt",
    header: "Criado em",
    sortable: true,
    format: "mutedId",
    access: (pf) =>
      pf.createdAt
        ? new Date(
            typeof pf.createdAt === "string"
              ? pf.createdAt
              : pf.createdAt,
          ).toLocaleDateString()
        : "—",
  },
];

export function paymentFormTableActions(
  onEdit: (id: string) => void,
  onDelete: (row: string) => void,
): (row: PaymentForm) => CrudTableAction<PaymentForm>[] {
  return (row) => [
    { label: "Editar", onClick: () => onEdit(row.id) },
    {
      label: "Excluir",
      destructive: true,
      onClick: () => onDelete(row.id),
    },
  ];
}
