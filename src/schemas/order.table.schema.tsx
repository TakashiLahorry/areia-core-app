import type {
    CrudColumnSchema,
    CrudTableAction,
} from "@/components/crud/crud-table.types";
import { Order, OrderChannel, OrderStatus } from "@/types/order";
import { formatBRL, formatRelative, orderStatusLabel } from "@/lib/format";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const channelLabel: Record<OrderChannel, string> = {
    [OrderChannel.ONLINE]: "Online",
    [OrderChannel.PDV]: "PDV",
};

const statusToneClass: Record<OrderStatus, string> = {
    [OrderStatus.PENDING]: "border-warning/40 text-warning",
    [OrderStatus.CONFIRMED]: "border-primary/40 text-primary",
    [OrderStatus.PREPARING]: "border-primary/40 text-primary",
    [OrderStatus.DELIVERED]: "border-border text-muted-foreground",
    [OrderStatus.FINALIZED]: "border-border text-muted-foreground",
    [OrderStatus.CANCELLED]: "border-destructive/40 text-destructive",
};

const FINAL_STATUSES: OrderStatus[] = [OrderStatus.DELIVERED, OrderStatus.FINALIZED, OrderStatus.CANCELLED];

export const buildOrderTableSchema = (
    onChangeStatus: (id: string, status: OrderStatus) => void,
): CrudColumnSchema<Order>[] => [
    {
        id: "code",
        header: "Pedido",
        sortable: true,
        format: "mutedId",
        access: (o) => o.code,
    },
    {
        id: "customer",
        header: "Cliente",
        sortable: true,
        format: "strong",
        access: (o) => o.customer?.name ?? "—",
    },
    {
        id: "channel",
        header: "Canal",
        sortable: true,
        format: "plain",
        access: (o) => channelLabel[o.channel] ?? "—",
    },
    {
        id: "seller",
        header: "Vendedor",
        sortable: true,
        format: "plain",
        access: (o) => o.seller?.name ?? "—",
    },
    {
        id: "status",
        header: "Status",
        sortable: true,
        align: "center",
        format: "custom",
        access: (o) => orderStatusLabel[o.status] ?? o.status,
        render: (o) => {
            if (FINAL_STATUSES.includes(o.status)) {
                return (
                    <div
                        className={`inline-flex h-8 w-[150px] items-center rounded-md border bg-muted/40 px-2.5 text-xs tabular-nums select-none ${statusToneClass[o.status] ?? ""}`}
                        title="Pedido finalizado — o status não pode ser alterado"
                    >
                        {orderStatusLabel[o.status] ?? o.status}
                    </div>
                );
            }
            return (
                <Select
                    value={o.status}
                    onValueChange={(v) => onChangeStatus(o.id, v as OrderStatus)}
                >
                    <SelectTrigger
                        className={`h-8 w-[150px] text-xs ${statusToneClass[o.status] ?? ""}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.values(OrderStatus).map((status) => (
                            <SelectItem key={status} value={status}>
                                {orderStatusLabel[status] ?? status}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        },
    },
    {
        id: "createdAt",
        header: "Criado",
        sortable: true,
        align: "right",
        format: "mutedId",
        access: (o) =>
            o.createdAt
                ? formatRelative(
                      typeof o.createdAt === "string"
                          ? o.createdAt
                          : new Date(o.createdAt).toISOString(),
                  )
                : "—",
    },
    {
        id: "total",
        header: "Total",
        sortable: true,
        align: "right",
        format: "tabular",
        access: (o) => formatBRL(o.total ?? 0),
    },
];

/** @deprecated use buildOrderTableSchema(onChangeStatus) */
export const orderTableSchema = buildOrderTableSchema(() => {});

export function orderTableActions(
    onEdit: (id: string) => void,
    onReceive: (id: string) => void,
    onDelete: (id: string) => void,
    onDownloadPdf?: (order: Order) => void,
    onSendWhatsapp?: (order: Order) => void,
): (row: Order) => CrudTableAction<Order>[] {
    return (row) => [
        ...(onDownloadPdf
            ? ([{ label: "PDF da nota", onClick: () => onDownloadPdf(row) }] as const)
            : []),
        ...(onSendWhatsapp
            ? ([{ label: "Enviar recibo no WhatsApp", onClick: () => onSendWhatsapp(row) }] as const)
            : []),
        { label: "Editar pedido", onClick: () => onEdit(row.id) },
        { label: "Receber", onClick: () => onReceive(row.id) },
        {
            label: "Excluir",
            destructive: true,
            onClick: () => onDelete(row.id),
        },
    ];
}
