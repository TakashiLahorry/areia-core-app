import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreateOrderDto, Order, UpdateOrderDto } from "@/types/order";
import { ManageOrderItemsDto } from "@/types/manage-order-items";

export class OrderService extends CRUDService<Order> {
    constructor(client: ApiClient) {
        super(client, "/orders");
    }

    async createOrder(id: string, order: CreateOrderDto): Promise<ApiResponse<Order>> {
        return this.client.post<Order>(`${this.endpoint}/${id}`, {
            body: order,
        });
    }

    async findOrder(id: string): Promise<ApiResponse<Order>> {
        return this.client.get<Order>(`${this.endpoint}/${id}`);
    }

    async findOrderByCode(code: string): Promise<ApiResponse<Order>> {
        return this.client.get<Order>(`${this.endpoint}/check/${code}`);
    }

    async findOrders(
        id: string,
        params?: { sellerId?: string },
    ): Promise<ApiResponse<Order[]>> {
        return this.client.get<Order[]>(`${this.endpoint}/all/${id}`, {
            params: params?.sellerId ? { sellerId: params.sellerId } : undefined,
        });
    }

    async updateOrder(id: string, order: UpdateOrderDto): Promise<ApiResponse<Order>> {
        return this.client.patch<Order>(`${this.endpoint}/${id}`, {
            body: order,
        });
    }

    async updateOrderItems(id: string, orderItems: ManageOrderItemsDto): Promise<ApiResponse<Order>> {
        return this.client.patch<Order>(`${this.endpoint}/${id}/items`, {
            body: orderItems,
        });
    }

    async deleteOrder(id: string) {
        return this.client.delete<Order>(`${this.endpoint}/${id}`);
    }
}