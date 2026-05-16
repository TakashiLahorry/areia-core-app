import { CreateCustomerDto, Customer } from "./customer";
import { OrderItem } from "./order-item";
import { PaymentPlan } from "./payment-plan";
import { Store } from "./store";
import type { UserRef } from "./user-ref";

export enum OrderStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    PREPARING = 'preparing',
    DELIVERED = 'delivered',
    FINALIZED = 'finalized',
    CANCELLED = 'cancelled'
}

export enum OrderChannel {
    ONLINE = 'online',
    PDV = 'pdv'
}

export enum OrderFulfillment {
    PICKUP = 'pickup',
    DELIVERY = 'delivery',
}

export interface Order {
    id: string;
    code: string;
    store: Store;
    customer: Customer;
    paymentPlan?: PaymentPlan | null;
    seller?: UserRef | null;
    status: OrderStatus;
    channel: OrderChannel;
    fulfillment?: OrderFulfillment;
    subtotal: number;
    discountType: "percentage" | "fixed";
    discount: number;
    deliveryFee?: number;
    total: number;
    items: OrderItem[];
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateOrderDto extends Partial<Omit<Order, 'id' | 'code' | 'paymentPlan' | 'store' | "items" | 'customer' | 'createdAt' | 'updatedAt'>> {
    customer?: string;
    paymentPlan?: string;
    customerPayload?: Partial<CreateCustomerDto>,
    items: {
        product: string;
        variant?: string;
        quantity: number;
    }[];
    /** Rótulo da forma de pagamento (checkout online); usado no aviso WhatsApp gerado no servidor. */
    onlinePaymentLabel?: string;
}

export interface UpdateOrderDto extends CreateOrderDto { }