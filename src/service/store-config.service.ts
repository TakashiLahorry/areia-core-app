import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreateStoreConfigDto, StoreConfig, UpdateStoreConfigDto } from "@/types/store-config";

export class StoreConfigService extends CRUDService<StoreConfig> {
    constructor(client: ApiClient) {
        super(client, "/store-configs");
    }

    async createStoreConfig(id: string, storeConfig: CreateStoreConfigDto): Promise<ApiResponse<StoreConfig>> {
        return this.client.post<StoreConfig>(`${this.endpoint}/${id}`, {
            body: storeConfig,
        });
    }

    async findStoreConfig(id: string): Promise<ApiResponse<StoreConfig>> {
        return this.client.get<StoreConfig>(`${this.endpoint}/${id}`);
    }

    async updateStoreConfig(id: string, storeConfig: UpdateStoreConfigDto): Promise<ApiResponse<StoreConfig>> {
        return this.client.patch<StoreConfig>(`${this.endpoint}/${id}`, {
            body: storeConfig,
        });
    }
}