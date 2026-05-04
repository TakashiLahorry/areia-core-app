import { Payment } from "./payment";
import { PaymentForm } from "./payment-form";

export interface PaymentInfo {
    id: string;
    payment: Payment;
    paymentForm: PaymentForm;
    amount: number;
}

export interface CreatePaymentInfoDto extends Partial<Omit<PaymentInfo, "id" | "payment" | "paymentForm">> { }
export interface UpdatePaymentInfoDto extends CreatePaymentInfoDto { }