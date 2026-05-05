import { Category } from "./category";
import { ProductVariant } from "./product-variant";
import { Store } from "./store";

export interface Product {
    id: string;
    store: Store;
    category: Category;
    name: string;
    description: string;
    barCode: string;
    price: number;
    stock: number;
    minimumStock: number;
    active: boolean;
    imageUrl: string;
    imagePublicId: string;
    images: string[];
    variants?: ProductVariant[];
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateProductDto extends Partial<Omit<Product, "id" | "store" | "category" | "variants" | "createdAt" | "updatedAt">> {
    category: string;
}
export interface UpdateProductDto extends CreateProductDto { }