import { CreateCustomerDto, Customer } from "./customer";
import { OrderItem } from "./order-item";
import { Store } from "./store";

export enum OrderStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    PREPARING = 'preparing',
    DELIVERED = 'delivered',
    CANCELLED = 'cancelled'
}

export enum OrderChannel {
    ONLINE = 'online',
    PDV = 'pdv'
}

export interface Order {
    id: string;
    code: string;
    store: Store;
    customer: Customer;
    status: OrderStatus;
    channel: OrderChannel;
    subtotal: number;
    discountType: "percentage" | "fixed";
    discount: number;
    total: number;
    items: OrderItem[];
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateOrderDto extends Partial<Omit<Order, 'id' | 'code' | 'store' | "items" | 'customer' | 'createdAt' | 'updatedAt'>> {
    customer?: string;
    customerPayload?: Partial<CreateCustomerDto>,
    items: {
        product: string;
        variant?: string;
        quantity: number;
    }[];
}

export interface UpdateOrderDto extends CreateOrderDto { }