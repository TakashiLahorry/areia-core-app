import { Store } from "./store";

export interface Category {
    id: string;
    store: Store;
    name: string;
    isPromo: boolean;
    promoDiscount: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateCategoryDto extends Partial<Omit<Category, "id" | "store" | "createdAt" | "updatedAt">> { }

export interface UpdateCategoryDto extends CreateCategoryDto { }