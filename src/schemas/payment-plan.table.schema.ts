import type { CrudColumnSchema, CrudTableAction } from "@/components/crud/crud-table.types";
import type { PaymentPlan } from "@/types/payment-plan";

const paymentPlanTypeLabel: Record<string, string> = {
  a_vista: "A vista",
  crediario: "Crediário",
  credito: "Crédito",
  debito: "Débito",
  pix: "Pix",
  boleto: "Boleto",
  outros: "Outros",
};

export const paymentPlanTableSchema: CrudColumnSchema<PaymentPlan>[] = [
  {
    id: "name",
    header: "Nome",
    sortable: true,
    format: "strong",
    access: (plan) => plan.name,
  },
  {
    id: "type",
    header: "Tipo",
    sortable: true,
    format: "mutedId",
    access: (plan) => paymentPlanTypeLabel[plan.type] ?? plan.type,
  },
  {
    id: "installments",
    header: "Parcelas",
    sortable: true,
    align: "center",
    format: "tabular",
    access: (plan) => (plan.generateInstallments ? `${plan.quantityInstallments}x` : "Nao"),
  },
  {
    id: "isActive",
    header: "Ativo",
    sortable: true,
    align: "center",
    format: "mutedId",
    access: (plan) => (plan.isActive ? "Sim" : "Nao"),
  },
  {
    id: "isDefault",
    header: "Padrao",
    sortable: true,
    align: "center",
    format: "mutedId",
    access: (plan) => (plan.isDefault ? "Sim" : "Nao"),
  },
];

export function paymentPlanTableActions(
  onEdit: (id: string) => void,
  onDelete: (id: string) => void,
): (row: PaymentPlan) => CrudTableAction<PaymentPlan>[] {
  return (row) => [
    { label: "Editar", onClick: () => onEdit(row.id) },
    { label: "Excluir", destructive: true, onClick: () => onDelete(row.id) },
  ];
}
