import type {
    CrudColumnSchema,
    CrudTableAction,
} from "@/components/crud/crud-table.types";
import { Customer } from "@/types/customer";

export const customerTableSchema: CrudColumnSchema<Customer>[] = [
    {
        id: "name",
        header: "Nome",
        sortable: true,
        format: "strong",
        access: (c) => c.name,
    },
    {
        id: "phone",
        header: "Celular",
        sortable: true,
        format: "mutedId",
        access: (c) => c.phone
    },
    {
        id: "address",
        header: "Endereço",
        sortable: true,
        format: "mutedId",
        access: (c) => {
            const parts = [c.address, c.neighborhood].filter(Boolean);
            return parts.length ? parts.join(", ") : "-";
        }
    },
    {
        id: "isDefault",
        header: "Padrão PDV",
        sortable: true,
        align: "center",
        format: "mutedId",
        access: (c) => c.isDefault ? 'Padrão' : '-'
    },
];

export function customerTableActions(
    onEdit: (id: string) => void,
    onDelete: (row: string) => void,
): (row: Customer) => CrudTableAction<Customer>[] {
    return (row) => [
        { label: "Editar", onClick: () => onEdit(row.id) },
        {
            label: "Excluir",
            destructive: true,
            onClick: () => onDelete(row.id),
        },
    ];
}
