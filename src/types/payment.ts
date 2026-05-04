import { Order } from "./order";
import { PaymentInfo } from "./payment-info";

export interface Payment {
    id: string;
    order: Order;
    totalPayable: number;
    discountType: "percentage" | "fixed";
    discount: number;
    totalPaid: number;
    change: number;
    paymentInfos: PaymentInfo[];
    createdAt: Date;
    updatedAt: Date;
}

/** Corpo do POST de pagamento: o pedido é passado apenas na URL (`/payments/:orderId`). */
export interface CreatePaymentDto
    extends Partial<Omit<Payment, "id" | "order" | "paymentInfos" | "createdAt" | "updatedAt">> {
    paymentInfos: {
        paymentForm: string;
        amount: number;
    }[];
}

export interface UpdatePaymentDto extends CreatePaymentDto { }