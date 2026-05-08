import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreatePaymentDto, Payment, UpdatePaymentDto } from "@/types/payment";

export class PaymentService extends CRUDService<Payment> {
    constructor(client: ApiClient) {
        super(client, "/payments");
    }

    /** O pedido identifica a loja no backend; `orderId` vai na URL, não no corpo. */
    async createPayment(orderId: string, payment: CreatePaymentDto): Promise<ApiResponse<Payment>> {
        return this.client.post<Payment>(`${this.endpoint}/${orderId}`, {
            body: payment,
        });
    }

    async receiveInstallment(installmentId: string, payment: CreatePaymentDto): Promise<ApiResponse<Payment>> {
        return this.client.post<Payment>(`${this.endpoint}/installments/${installmentId}/receive`, {
            body: payment,
        });
    }

    async generateInstallmentReceipt(installmentId: string): Promise<ApiResponse<any>> {
        return this.client.get<any>(`installments/${installmentId}/recebimento`);
    }

    async findPayment(id: string): Promise<ApiResponse<Payment>> {
        return this.client.get<Payment>(`${this.endpoint}/${id}`);
    }

    async findPayments(id: string): Promise<ApiResponse<Payment[]>> {
        return this.client.get<Payment[]>(`${this.endpoint}/all/${id}`);
    }

    async updatePayment(id: string, payment: UpdatePaymentDto): Promise<ApiResponse<Payment>> {
        return this.client.patch<Payment>(`${this.endpoint}/${id}`, {
            body: payment,
        });
    }

    async deletePayment(id: string) {
        return this.client.delete<Payment>(`${this.endpoint}/${id}`);
    }
}