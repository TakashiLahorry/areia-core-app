import { ApiClient, ApiResponse, CRUDService } from "./api";
import { Store, UpdateStoreDto } from "@/types/store";

export class StoreService extends CRUDService<Store> {
    constructor(client: ApiClient) {
        super(client, "/stores");
    }

    async findStore(id: string): Promise<ApiResponse<Store>> {
        return this.client.get<Store>(`${this.endpoint}/${id}`);
    }

    async findStoreBySlug(slug: string): Promise<ApiResponse<Store>> {
        return this.client.get<Store>(`${this.endpoint}/slug/${slug}`);
    }

    async findStores(id: string): Promise<ApiResponse<Store[]>> {
        return this.client.get<Store[]>(`${this.endpoint}/all/${id}`);
    }

    async updateStore(id: string, store: UpdateStoreDto): Promise<ApiResponse<Store>> {
        return this.client.patch<Store>(`${this.endpoint}/${id}`, {
            body: store,
        });
    }

    async createStore(
        tenantId: string,
        data: { name: string },
    ): Promise<ApiResponse<Store>> {
        return this.client.post<Store>(`${this.endpoint}/${tenantId}`, {
            body: data,
        });
    }
}