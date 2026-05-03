import { Order } from "./order";
import { Product } from "./product";
import { ProductVariant } from "./product-variant";

export interface OrderItem {
    id: string;
    order: Order;
    product: Product;
    variant?: ProductVariant;
    quantity: number;
    unitPrice: number;
    total: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateOrderItemDto extends Partial<Omit<OrderItem, 'id' | 'order' | 'product' | 'variant' | 'createdAt' | 'updatedAt'>> {
    product: string;
    variant?: string;
    quantity: number;
    unitPrice: number;
    total: number;
}

export interface UpdateOrderItemDto extends CreateOrderItemDto { }