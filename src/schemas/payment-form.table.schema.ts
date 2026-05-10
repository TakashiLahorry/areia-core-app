import type {
  CrudColumnSchema,
  CrudTableAction,
} from "@/components/crud/crud-table.types";
import { PaymentFormType, type PaymentForm } from "@/types/payment-form";

const PAYMENT_FORM_TYPE_LABEL: Record<PaymentFormType, string> = {
  [PaymentFormType.PIX]: "Pix",
  [PaymentFormType.CREDIT_CARD]: "Cartao de credito",
  [PaymentFormType.DEBIT_CARD]: "Cartao de debito",
  [PaymentFormType.CASH]: "Dinheiro",
  [PaymentFormType.BOLETO]: "Boleto",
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
    id: "isActive",
    header: "Ativa",
    sortable: true,
    align: "center",
    format: "mutedId",
    access: (pf) => (pf.isActive ? "Sim" : "Não"),
  },
  {
    id: "type",
    header: "Tipo",
    sortable: true,
    align: "center",
    format: "mutedId",
    access: (pf) => PAYMENT_FORM_TYPE_LABEL[pf.type] ?? pf.type,
  },
  {
    id: "createdAt",
    header: "Criado em",
    sortable: true,
    align: "right",
    format: "tabular",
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
