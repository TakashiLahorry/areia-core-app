import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreateProductVariantDto, ProductVariant, UpdateProductVariantDto } from "@/types/product-variant";

export class ProductVariantService extends CRUDService<ProductVariant> {
    constructor(client: ApiClient) {
        super(client, "/product-variants");
    }

    async createProductVariant(id: string, variant: CreateProductVariantDto): Promise<ApiResponse<ProductVariant>> {
        return this.client.post<ProductVariant>(`${this.endpoint}/${id}`, {
            body: variant,
        });
    }

    async findProductVariant(id: string): Promise<ApiResponse<ProductVariant>> {
        return this.client.get<ProductVariant>(`${this.endpoint}/${id}`);
    }

    async findProductVariants(id: string): Promise<ApiResponse<ProductVariant[]>> {
        return this.client.get<ProductVariant[]>(`${this.endpoint}/all/${id}`);
    }

    async updateProductVariant(id: string, variant: UpdateProductVariantDto): Promise<ApiResponse<ProductVariant>> {
        return this.client.patch<ProductVariant>(`${this.endpoint}/${id}`, {
            body: variant,
        });
    }

    async deleteProductVariant(id: string) {
        return this.client.delete<ProductVariant>(`${this.endpoint}/${id}`);
    }
}