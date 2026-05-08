import { AccountsReceivable } from "./accounts-receivable";

export type ReceivableInstallmentStatus = "pending" | "paid" | "overdue";

export interface AccountsReceivableInfo {
    id: string;
    accounts_receivable: AccountsReceivable;
    installment: number;
    dueDate: Date;
    amount: number;
    penaltyFee: number;
    interestFee: number;
    totalAmount: number;
    status: ReceivableInstallmentStatus;
    paymentDate: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateAccountsReceivableInfoDto extends Partial<Omit<AccountsReceivableInfo, "id" | "accounts_receivable" | "createdAt" | "updatedAt">> {
    accountsReceivable: string;
}

export interface UpdateAccountsReceivableInfoDto extends CreateAccountsReceivableInfoDto { }
