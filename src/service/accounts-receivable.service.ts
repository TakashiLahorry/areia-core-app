import { AccountsReceivable, CreateAccountsReceivableDto, UpdateAccountsReceivableDto } from "@/types/accounts-receivable";
import { ApiClient, ApiResponse, CRUDService } from "./api";
import { parseContentDispositionFilename } from "@/lib/pdf/pdfBinary";

export class AccountsReceivableService extends CRUDService<AccountsReceivable> {
    constructor(client: ApiClient) {
        super(client, "/accounts-receivable");
    }

    async createAccountsReceivable(id: string, payload: CreateAccountsReceivableDto): Promise<ApiResponse<AccountsReceivable>> {
        return this.client.post<AccountsReceivable>(`${this.endpoint}/${id}`, {
            body: payload,
        });
    }

    async findAccountsReceivable(id: string): Promise<ApiResponse<AccountsReceivable>> {
        return this.client.get<AccountsReceivable>(`${this.endpoint}/${id}`);
    }

    async findAccountsReceivables(id: string): Promise<ApiResponse<AccountsReceivable[]>> {
        return this.client.get<AccountsReceivable[]>(`${this.endpoint}/all/${id}`);
    }

    async getBookletPdf(id: string): Promise<{ buffer: ArrayBuffer; filename: string }> {
        const encoded = encodeURIComponent(id);
        const { data, contentDisposition } = await this.client.getBinary(`${this.endpoint}/${encoded}/booklet`);
        const fallback = `carne-${id}.pdf`;
        return {
            buffer: data,
            filename: parseContentDispositionFilename(contentDisposition, fallback),
        };
    }

    async updateAccountsReceivable(id: string, payload: UpdateAccountsReceivableDto): Promise<ApiResponse<AccountsReceivable>> {
        return this.client.patch<AccountsReceivable>(`${this.endpoint}/${id}`, {
            body: payload,
        });
    }

    async deleteAccountsReceivable(id: string) {
        return this.client.delete<AccountsReceivable>(`${this.endpoint}/${id}`);
    }

    async reschedulePendingInstallments(
        accountId: string,
        payload: { firstDueDate: string },
    ): Promise<
        ApiResponse<{ account: AccountsReceivable; paymentBookletPdfBase64?: string }>
    > {
        const encoded = encodeURIComponent(accountId);
        return this.client.post<{ account: AccountsReceivable; paymentBookletPdfBase64?: string }>(
            `${this.endpoint}/${encoded}/reschedule-installments`,
            { body: payload },
        );
    }
}
