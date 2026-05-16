import type { CrudColumnSchema } from "@/components/crud/crud-table.types";
import type { Payment } from "@/types/payment";
import { formatBRL } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

function formatDt(value: Date | string | undefined) {
  if (!value) return "—";
  const iso =
    typeof value === "string" ? value : new Date(value).toISOString();
  return new Date(iso).toLocaleString("pt-BR");
}

export function buildPaymentTableSchema(): CrudColumnSchema<Payment>[] {
  const getOrder = (payment: Payment) => payment.order ?? payment.accountsReceivable?.order ?? null;
  const getCustomerName = (payment: Payment) =>
    payment.order?.customer?.name ??
    payment.accountsReceivable?.customer?.name ??
    "—";

  return [
    {
      id: "createdAt",
      header: "Data",
      sortable: true,
      align: "right",
      format: "mutedId",
      access: (p) => formatDt(p.createdAt),
    },
    {
      id: "type",
      header: "Tipo",
      sortable: false,
      align: "center",
      format: "custom",
      access: () => "",
      render: (p) => (
        <div className="flex justify-center">
          {p.accountsReceivableInfo ? (
            <Badge variant="secondary" className="text-xs">
              Parcela {p.accountsReceivableInfo.installment}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs">
              Pedido
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: "order",
      header: "Pedido",
      sortable: true,
      format: "mutedId",
      access: (p) => getOrder(p)?.code ?? "—",
    },
    {
      id: "customer",
      header: "Cliente",
      sortable: true,
      format: "strong",
      access: (p) => getCustomerName(p),
    },
    {
      id: "receivedBy",
      header: "Recebido por",
      sortable: true,
      format: "plain",
      access: (p) => p.receivedBy?.name ?? "—",
    },
    {
      id: "orderSeller",
      header: "Vendedor (pedido)",
      sortable: true,
      format: "plain",
      access: (p) => getOrder(p)?.seller?.name ?? "—",
    },
    {
      id: "discount",
      header: "Desconto",
      sortable: true,
      align: "right",
      format: "tabular",
      access: (p) =>
        p.discountType === "percentage"
          ? `${p.discount}%`
          : formatBRL(p.discount ?? 0),
    },
    {
      id: "payable",
      header: "A pagar",
      sortable: true,
      align: "right",
      format: "tabular",
      access: (p) => formatBRL(p.totalPayable ?? 0),
    },
    {
      id: "paid",
      header: "Recebido",
      sortable: true,
      align: "right",
      format: "tabular",
      access: (p) => formatBRL(p.totalPaid ?? 0),
    },
    {
      id: "change",
      header: "Troco",
      sortable: true,
      align: "right",
      format: "tabular",
      access: (p) => formatBRL(p.change ?? 0),
    },
    {
      id: "infos",
      header: "Formas",
      sortable: false,
      format: "plain",
      access: (p) =>
        (p.paymentInfos ?? [])
          .map(
            (pi) =>
              `${(pi.paymentForm as { name?: string })?.name ?? "?"} (${formatBRL(pi.amount)})`,
          )
          .join(" · ") || "—",
    },
  ];
}
