import { Order } from "./order";
import { PaymentInfo } from "./payment-info";
import { AccountsReceivable } from "./accounts-receivable";
import { AccountsReceivableInfo } from "./accounts-receivable-info";
import type { UserRef } from "./user-ref";

export interface Payment {
    id: string;
    order: Order | null;
    accountsReceivable?: AccountsReceivable | null;
    accountsReceivableInfo?: AccountsReceivableInfo | null;
    totalPayable: number;
    discountType: "percentage" | "fixed";
    discount: number;
    totalPaid: number;
    change: number;
    receivedBy?: UserRef | null;
    paymentInfos: PaymentInfo[];
    createdAt: Date;
    updatedAt: Date;
}

export interface CreatePaymentDto
    extends Partial<Omit<Payment, "id" | "order" | "paymentInfos" | "accountsReceivableInfo" | "createdAt" | "updatedAt">> {
    accountsReceivableInfo?: string;
    paymentInfos: {
        paymentForm: string;
        amount: number;
    }[];
}

export interface UpdatePaymentDto extends CreatePaymentDto { }