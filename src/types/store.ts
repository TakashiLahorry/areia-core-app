import { Category } from "./category";
import { PaymentForm } from "./payment-form";
import { Product } from "./product";
import { StoreConfig } from "./store-config";
import { Tenant } from "./tenant";
import { StoreTheme } from "./theme";

export interface Store {
    id: string;
    tenant: Tenant;
    active: boolean;
    subdomain?: string;
    name: string;
    slug: string;
    whatsAppNumber?: string;
    instagramLink?: string;
    email?: string;
    cellphone?: string;
    open: boolean;
    openingHours?: string;
    deliveryFee: number;
    minimumOrderAmount: number;
    description?: string;
    logoUrl?: string;
    coverImageUrl?: string;
    zipCode?: string;
    address?: string;
    city?: string;
    state?: string;
    theme?: StoreTheme;
    config?: StoreConfig;
    categories?: Category[];
    products?: Product[];
    paymentForms?: PaymentForm[];
    createdAt: Date;
    updatedAt?: Date;
}

export interface CreateStoreDto extends Partial<Omit<Store, "id" | "tenant" | "createdAt" | "updatedAt">> {
    tenant: string;
}

export interface UpdateStoreDto extends CreateStoreDto { }