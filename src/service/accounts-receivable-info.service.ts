import {
    AccountsReceivableInfo,
    CreateAccountsReceivableInfoDto,
    UpdateAccountsReceivableInfoDto,
} from "@/types/accounts-receivable-info";
import { ApiClient, ApiResponse, CRUDService } from "./api";

export class AccountsReceivableInfoService extends CRUDService<AccountsReceivableInfo> {
    constructor(client: ApiClient) {
        super(client, "/accounts-receivable-info");
    }

    async createAccountsReceivableInfo(id: string, payload: CreateAccountsReceivableInfoDto): Promise<ApiResponse<AccountsReceivableInfo>> {
        return this.client.post<AccountsReceivableInfo>(`${this.endpoint}/${id}`, {
            body: payload,
        });
    }

    async findAccountsReceivableInfo(id: string): Promise<ApiResponse<AccountsReceivableInfo>> {
        return this.client.get<AccountsReceivableInfo>(`${this.endpoint}/${id}`);
    }

    async findAccountsReceivableInfos(id: string): Promise<ApiResponse<AccountsReceivableInfo[]>> {
        return this.client.get<AccountsReceivableInfo[]>(`${this.endpoint}/all/${id}`);
    }

    async updateAccountsReceivableInfo(id: string, payload: UpdateAccountsReceivableInfoDto): Promise<ApiResponse<AccountsReceivableInfo>> {
        return this.client.patch<AccountsReceivableInfo>(`${this.endpoint}/${id}`, {
            body: payload,
        });
    }

    async deleteAccountsReceivableInfo(id: string) {
        return this.client.delete<AccountsReceivableInfo>(`${this.endpoint}/${id}`);
    }
}
