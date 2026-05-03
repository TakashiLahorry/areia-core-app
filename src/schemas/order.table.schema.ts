import type {
    CrudColumnSchema,
    CrudTableAction,
} from "@/components/crud/crud-table.types";
import { Order, OrderChannel, OrderStatus } from "@/types/order";
import { formatBRL, formatRelative, orderStatusLabel } from "@/lib/format";

const channelLabel: Record<OrderChannel, string> = {
    [OrderChannel.ONLINE]: "Online",
    [OrderChannel.PDV]: "PDV",
};

export const orderTableSchema: CrudColumnSchema<Order>[] = [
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
        id: "status",
        header: "Status",
        sortable: true,
        format: "plain",
        access: (o) => orderStatusLabel[o.status] ?? o.status,
    },
    {
        id: "createdAt",
        header: "Criado",
        sortable: true,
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
        format: "strong",
        access: (o) => formatBRL((o.total ?? 0) / 1),
    },
];

export function orderTableActions(
    onEdit: (id: string) => void,
    onReceive: (id: string) => void,
    onChangeStatus: (id: string, status: OrderStatus) => void,
    onDelete: (id: string) => void,
): (row: Order) => CrudTableAction<Order>[] {
    return (row) => [
        { label: "Editar pedido", onClick: () => onEdit(row.id) },
        { label: "Receber", onClick: () => onReceive(row.id) },
        ...Object.values(OrderStatus)
            .filter((s) => s !== row.status)
            .map((status) => ({
                label: `Marcar como ${orderStatusLabel[status] ?? status}`,
                onClick: () => onChangeStatus(row.id, status),
            })),
        {
            label: "Excluir",
            destructive: true,
            onClick: () => onDelete(row.id),
        },
    ];
}
