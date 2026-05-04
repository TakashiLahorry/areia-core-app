import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreatePaymentFormDto, PaymentForm, UpdatePaymentFormDto } from "@/types/payment-form";

export class PaymentFormService extends CRUDService<PaymentForm> {
    constructor(client: ApiClient) {
        super(client, "/payment-forms");
    }

    async createPaymentForm(id: string, paymentForm: CreatePaymentFormDto): Promise<ApiResponse<PaymentForm>> {
        return this.client.post<PaymentForm>(`${this.endpoint}/${id}`, {
            body: paymentForm,
        });
    }

    async findPaymentForm(id: string): Promise<ApiResponse<PaymentForm>> {
        return this.client.get<PaymentForm>(`${this.endpoint}/${id}`);
    }

    async findPaymentForms(id: string): Promise<ApiResponse<PaymentForm[]>> {
        return this.client.get<PaymentForm[]>(`${this.endpoint}/all/${id}`);
    }

    async updatePaymentForm(id: string, paymentForm: UpdatePaymentFormDto): Promise<ApiResponse<PaymentForm>> {
        return this.client.patch<PaymentForm>(`${this.endpoint}/${id}`, {
            body: paymentForm,
        });
    }

    async deletePaymentForm(id: string) {
        return this.client.delete<PaymentForm>(`${this.endpoint}/${id}`);
    }
}