import { ApiClient, ApiResponse } from "./api";
import type {
  CreateStoreUserPayload,
  StoreUserDto,
  UpdateStoreUserPayload,
} from "@/types/store-user";

export class StoreUsersService {
  constructor(private client: ApiClient) {}

  list(storeId: string): Promise<ApiResponse<StoreUserDto[]>> {
    return this.client.get<StoreUserDto[]>(`/stores/${storeId}/users`);
  }

  create(
    storeId: string,
    body: CreateStoreUserPayload,
  ): Promise<ApiResponse<StoreUserDto>> {
    return this.client.post<StoreUserDto>(`/stores/${storeId}/users`, { body });
  }

  update(
    storeId: string,
    userId: string,
    body: UpdateStoreUserPayload,
  ): Promise<ApiResponse<StoreUserDto>> {
    return this.client.patch<StoreUserDto>(`/stores/${storeId}/users/${userId}`, {
      body,
    });
  }

  delete(storeId: string, userId: string): Promise<ApiResponse<void>> {
    return this.client.delete<void>(`/stores/${storeId}/users/${userId}`);
  }
}
