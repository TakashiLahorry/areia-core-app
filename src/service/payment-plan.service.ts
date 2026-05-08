import { CreatePaymentPlanDto, PaymentPlan, UpdatePaymentPlanDto } from "@/types/payment-plan";
import { ApiClient, ApiResponse, CRUDService } from "./api";

export class PaymentPlanService extends CRUDService<PaymentPlan> {
    constructor(client: ApiClient) {
        super(client, "/payment-plans");
    }

    async createPaymentPlan(id: string, paymentPlan: CreatePaymentPlanDto): Promise<ApiResponse<PaymentPlan>> {
        return this.client.post<PaymentPlan>(`${this.endpoint}/${id}`, {
            body: paymentPlan,
        });
    }

    async findPaymentPlan(id: string): Promise<ApiResponse<PaymentPlan>> {
        return this.client.get<PaymentPlan>(`${this.endpoint}/${id}`);
    }

    async findPaymentPlans(id: string): Promise<ApiResponse<PaymentPlan[]>> {
        return this.client.get<PaymentPlan[]>(`${this.endpoint}/all/${id}`);
    }

    async updatePaymentPlan(id: string, paymentPlan: UpdatePaymentPlanDto): Promise<ApiResponse<PaymentPlan>> {
        return this.client.patch<PaymentPlan>(`${this.endpoint}/${id}`, {
            body: paymentPlan,
        });
    }

    async deletePaymentPlan(id: string) {
        return this.client.delete<PaymentPlan>(`${this.endpoint}/${id}`);
    }
}
