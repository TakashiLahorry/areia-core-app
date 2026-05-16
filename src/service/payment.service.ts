import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreatePaymentDto, Payment, UpdatePaymentDto } from "@/types/payment";
import { PaymentWithPix } from "@/types/pix-payment";

export class PaymentService extends CRUDService<Payment> {
    constructor(client: ApiClient) {
        super(client, "/payments");
    }

    /** O pedido identifica a loja no backend; `orderId` vai na URL, não no corpo. */
    async createPayment(orderId: string, payment: CreatePaymentDto): Promise<ApiResponse<PaymentWithPix>> {
        return this.client.post<PaymentWithPix>(`${this.endpoint}/${orderId}`, {
            body: payment,
        });
    }

    async receiveInstallment(installmentId: string, payment: CreatePaymentDto): Promise<ApiResponse<PaymentWithPix>> {
        return this.client.post<PaymentWithPix>(`${this.endpoint}/installments/${installmentId}/receive`, {
            body: payment,
        });
    }

    async generateInstallmentReceipt(installmentId: string): Promise<ApiResponse<any>> {
        return this.client.get<any>(`installments/${installmentId}/recebimento`);
    }

    async findPayment(id: string): Promise<ApiResponse<PaymentWithPix>> {
        return this.client.get<PaymentWithPix>(`${this.endpoint}/${id}`);
    }

    async cancelPixPayment(id: string): Promise<ApiResponse<PaymentWithPix>> {
        return this.client.post<PaymentWithPix>(`${this.endpoint}/${id}/pix/cancel`);
    }

    async regeneratePixPayment(id: string): Promise<ApiResponse<PaymentWithPix>> {
        return this.client.post<PaymentWithPix>(`${this.endpoint}/${id}/pix/regenerate`);
    }

    async findPayments(
        id: string,
        params?: { receivedById?: string },
    ): Promise<ApiResponse<Payment[]>> {
        return this.client.get<Payment[]>(`${this.endpoint}/all/${id}`, {
            params: params?.receivedById ? { receivedById: params.receivedById } : undefined,
        });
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