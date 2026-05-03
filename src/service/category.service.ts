import { Category, CreateCategoryDto, UpdateCategoryDto } from "@/types/category";
import { ApiClient, ApiResponse, CRUDService } from "./api";

export class CategoryService extends CRUDService<Category> {
    constructor(client: ApiClient) {
        super(client, "/categories");
    }

    async createCategory(id: string, category: CreateCategoryDto): Promise<ApiResponse<Category>> {
        return this.client.post<Category>(`${this.endpoint}/${id}`, {
            body: category,
        });
    }

    async findCategory(id: string): Promise<ApiResponse<Category>> {
        return this.client.get<Category>(`${this.endpoint}/${id}`);
    }

    async findCategories(id: string): Promise<ApiResponse<Category[]>> {
        return this.client.get<Category[]>(`${this.endpoint}/all/${id}`);
    }

    async updateCategory(id: string, category: UpdateCategoryDto): Promise<ApiResponse<Category>> {
        return this.client.patch<Category>(`${this.endpoint}/${id}`, {
            body: category,
        });
    }

    async deleteCategory(id: string) {
        return this.client.delete<Category>(`${this.endpoint}/${id}`);
    }
}