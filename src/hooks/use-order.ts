import { useStore } from "@/contexts/StoreContext";
import { orderService } from "@/service";
import {
    CreateOrderDto,
    Order,
    OrderChannel,
    OrderStatus,
    UpdateOrderDto,
} from "@/types/order";
import { ManageOrderItemsDto } from "@/types/manage-order-items";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import { getUserFacingApiMessage } from "@/lib/api-error";

const buildEmptyForm = (): CreateOrderDto => ({
    customer: "",
    items: [],
    status: OrderStatus.PENDING,
    channel: OrderChannel.PDV,
    subtotal: 0,
    discount: 0,
    discountType: "percentage",
    total: 0,
});

export const useOrder = () => {
    const { store } = useStore();
    const [searchParams] = useSearchParams();

    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [searchParam, setSearchParam] = useState(() => searchParams.get("q") ?? "");
    const [sellerFilterId, setSellerFilterId] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<CreateOrderDto>(buildEmptyForm());

    const fetchOrders = useCallback(async () => {
        if (!store?.id) {
            toast.error("Loja não vinculada ao sistema!");
            return;
        }

        setIsLoading(true);
        try {
            const response = await orderService.findOrders(
                store.id,
                sellerFilterId ? { sellerId: sellerFilterId } : undefined,
            );
            setOrders(response.data ?? []);
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
        } finally {
            setIsLoading(false);
        }
    }, [store?.id, sellerFilterId]);

    const findOrder = useCallback(async (id: string) => {
        try {
            const response = await orderService.findOrder(id);
            return response.data;
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
            return null;
        }
    }, []);

    const resetForm = () => {
        setForm(buildEmptyForm());
        setEditingId(null);
    };

    const handleCreate = async (
        data: CreateOrderDto,
    ): Promise<Order | null> => {
        if (!store?.id) {
            toast.error("Loja não vinculada ao sistema!");
            return null;
        }

        setIsSaving(true);
        try {
            const response = await orderService.createOrder(store.id, data);
            await fetchOrders();
            toast.success("Pedido criado com sucesso.");
            return response.data;
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
            return null;
        } finally {
            setIsSaving(false);
        }
    };

    const handleUpdate = async (
        id: string,
        data: UpdateOrderDto,
    ): Promise<Order | null> => {
        setIsSaving(true);
        try {
            data.discount = Number(data.discount);

            const response = await orderService.updateOrder(id, data);
            await fetchOrders();
            toast.success("Pedido atualizado com sucesso.");
            return response.data;
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
            return null;
        } finally {
            setIsSaving(false);
        }
    };

    const handleUpdateItems = async (
        id: string,
        items: ManageOrderItemsDto,
    ): Promise<Order | null> => {
        setIsSaving(true);
        try {
            const response = await orderService.updateOrderItems(id, items);
            await fetchOrders();
            toast.success("Itens do pedido atualizados.");
            return response.data;
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
            return null;
        } finally {
            setIsSaving(false);
        }
    };

    const handleStatusChange = async (id: string, status: OrderStatus) => {
        const target = orders.find((o) => o.id === id);
        if (!target) return;
        if (
            target.status === OrderStatus.DELIVERED ||
            target.status === OrderStatus.FINALIZED ||
            target.status === OrderStatus.CANCELLED
        ) {
            toast.error("Não é possível alterar o status de um pedido finalizado.");
            return;
        }

        // atualização otimista
        setOrders((prev) =>
            prev.map((o) => (o.id === id ? { ...o, status } : o)),
        );

        try {
            await orderService.updateOrder(id, {
                customer: target.customer?.id,
                paymentPlan: target.paymentPlan?.id,
                items: target.items.map((it) => ({
                    product: it.product?.id,
                    variant: it.variant?.id,
                    quantity: it.quantity,
                })),
                status,
                channel: target.channel,
                subtotal: Number(target.subtotal),
                discount: Number(target.discount),
                discountType: target.discountType,
                total: Number(target.total),
            });
            toast.success("Status do pedido atualizado.");
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
            // rollback
            await fetchOrders();
        }
    };

    const handleDelete = async (id: string) => {
        if (!id) {
            toast.error("Nenhum pedido selecionado.");
            return;
        }

        try {
            await orderService.deleteOrder(id);
            await fetchOrders();
            toast.success("Pedido removido com sucesso.");
        } catch (error) {
            console.error(error);
            toast.error(getUserFacingApiMessage(error));
        }
    };

    const filtered = useMemo(() => {
        const term = searchParam.toLowerCase().trim();
        if (!term) return orders;
        return orders.filter(
            (o) =>
                o.code?.toLowerCase().includes(term) ||
                o.customer?.name?.toLowerCase().includes(term),
        );
    }, [orders, searchParam]);

    useEffect(() => {
        if (store?.id) {
            void fetchOrders();
        }
    }, [store?.id, fetchOrders]);

    return {
        orders: filtered,
        rawOrders: orders,
        isLoading,
        isSaving,
        searchParam,
        sellerFilterId,
        editingId,
        form,

        setForm,
        setEditingId,
        setSearchParam,
        setSellerFilterId,

        fetchOrders,
        findOrder,
        resetForm,
        handleCreate,
        handleUpdate,
        handleUpdateItems,
        handleStatusChange,
        handleDelete,
    };
};
