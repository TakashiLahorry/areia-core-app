import { Customer } from "./customer";
import { Order } from "./order";
import { PaymentPlan } from "./payment-plan";
import { Store } from "./store";

export interface AccountsReceivable {
    id: string;
    store: Store;
    order: Order;
    customer: Customer;
    paymentPlan?: PaymentPlan | null;
    installments: number;
    amount: number;
    discount: number;
    downPaymentAmount: number;
    totalAmount: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateAccountsReceivableDto extends Partial<Omit<AccountsReceivable, "id" | "order" | "customer" | "createdAt" | "updatedAt">> {
    order: string;
    customer: string;
}

export interface UpdateAccountsReceivableDto extends CreateAccountsReceivableDto { }
