import { Store } from "./store";

export interface Customer {
    id: string;
    store: Store;
    name: string;
    email: string;
    phone: string;
    phoneIsWhatsapp: boolean;
    whatsapp: string;
    zipCode: string;
    address: string;
    neighborhood: string;
    city: string;
    state: string;
    isActive: boolean;
    status: "in_days" | "in_debit";
    totalDebit?: number;
    isDefault: boolean;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateCustomerDto extends Partial<Omit<Customer, "id" | "store" | "createdAt" | "updatedAt">> { }
export interface UpdateCustomerDto extends CreateCustomerDto { }