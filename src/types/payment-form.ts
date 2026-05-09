import { Store } from "./store";

export enum PaymentFormType {
    PIX = "pix",
    CREDIT_CARD = "credit_card",
    DEBIT_CARD = "debit_card",
    CASH = "cash",
    BOLETO = "boleto",
}

export interface PaymentForm {
    id: string;
    store: Store;
    name: string;
    type: PaymentFormType;
    showInCheckout: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreatePaymentFormDto extends Partial<Omit<PaymentForm, "id" | "store" | "createdAt" | "updatedAt">> { }
export interface UpdatePaymentFormDto extends CreatePaymentFormDto { }