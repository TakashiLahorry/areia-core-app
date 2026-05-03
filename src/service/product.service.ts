import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreateProductDto, Product, UpdateProductDto } from "@/types/product";

export class ProductService extends CRUDService<Product> {
    constructor(client: ApiClient) {
        super(client, "/products");
    }

    async createProduct(id: string, product: CreateProductDto): Promise<ApiResponse<Product>> {
        return this.client.post<Product>(`${this.endpoint}/${id}`, {
            body: product,
        });
    }

    async findProduct(id: string): Promise<ApiResponse<Product>> {
        return this.client.get<Product>(`${this.endpoint}/${id}`);
    }

    async findProducts(id: string): Promise<ApiResponse<Product[]>> {
        return this.client.get<Product[]>(`${this.endpoint}/all/${id}`);
    }

    async updateProduct(id: string, product: UpdateProductDto): Promise<ApiResponse<Product>> {
        return this.client.patch<Product>(`${this.endpoint}/${id}`, {
            body: product,
        });
    }

    async deleteProduct(id: string) {
        return this.client.delete<Product>(`${this.endpoint}/${id}`);
    }
}