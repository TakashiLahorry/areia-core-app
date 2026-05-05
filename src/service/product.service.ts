import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreateProductDto, Product, UpdateProductDto } from "@/types/product";

export interface CreateManyProductsResponse {
    created: number;
    updated: number;
    skipped: number;
    errors: number;
    data: {
        created: Product[];
        updated: Product[];
    };
}

export class ProductService extends CRUDService<Product> {
    constructor(client: ApiClient) {
        super(client, "/products");
    }

    async createProduct(id: string, product: CreateProductDto): Promise<ApiResponse<Product>> {
        return this.client.post<Product>(`${this.endpoint}/${id}`, {
            body: product,
        });
    }

    async createManyProducts(id: string, products: CreateProductDto[]): Promise<ApiResponse<CreateManyProductsResponse>> {
        return this.client.post<CreateManyProductsResponse>(`${this.endpoint}/many/${id}`, {
            body: products,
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