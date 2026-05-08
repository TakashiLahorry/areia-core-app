import { Store } from "./store";

export interface PaymentPlan {
    id: string;
    store: Store;
    name: string;
    type: string;
    requiresDownPayment: boolean;
    downPayment: number;
    maximumDiscount: number;
    minimumPurchase: number;
    installmentInterval: number;
    generateInstallments: boolean;
    printsPaymentBooklet: boolean;
    quantityInstallments: number;
    isDefault: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreatePaymentPlanDto extends Partial<Omit<PaymentPlan, "id" | "store" | "createdAt" | "updatedAt">> { }
export interface UpdatePaymentPlanDto extends CreatePaymentPlanDto { }
