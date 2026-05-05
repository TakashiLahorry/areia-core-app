import { Product } from "./product";

export interface ProductVariant {
    id: string;
    product: Product;
    name: string;
    barCode: string;
    price: number;
    stock: number;
    imageUrl: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateProductVariantDto extends Partial<Omit<ProductVariant, "id" | "product" | "createdAt" | "updatedAt">> { }
export interface UpdateProductVariantDto extends CreateProductVariantDto { }