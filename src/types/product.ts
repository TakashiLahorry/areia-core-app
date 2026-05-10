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
    /** Quando false, vitrine mostra "Sob consulta" em vez do preço. Default true. */
    showPriceInCatalog?: boolean;
    /** Quando false, permite pedido e baixa mesmo com estoque negativo. Default true. */
    validateStock?: boolean;
    imageUrl: string;
    imagePublicId: string;
    images: string[];
    ean: string | null;
    supplierTaxId: string | null;
    supplierProductCode: string | null;
    ncm: string | null;
    commercialUnit: string | null;
    normalizedName: string | null;
    fiscalFingerprint: string | null;
    variants?: ProductVariant[];
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateProductDto extends Partial<Omit<Product, "id" | "store" | "category" | "variants" | "createdAt" | "updatedAt">> {
    category: string;
}
export interface UpdateProductDto extends CreateProductDto { }