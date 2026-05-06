import { Store } from "./store";

export interface PaymentForm {
    id: string;
    store: Store;
    name: string;
    type: string; // e.g., "credit_card", "debit_card", "paypal", etc.
    generateInstallments: boolean;
    quantityInstallments: number;
    showInCheckout: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreatePaymentFormDto extends Partial<Omit<PaymentForm, "id" | "store" | "createdAt" | "updatedAt">> { }
export interface UpdatePaymentFormDto extends CreatePaymentFormDto { }