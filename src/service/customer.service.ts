import { ApiClient, ApiResponse, CRUDService } from "./api";
import { CreateCustomerDto, Customer, UpdateCustomerDto } from "@/types/customer";

export class CustomerService extends CRUDService<Customer> {
    constructor(client: ApiClient) {
        super(client, "/customers");
    }

    async createCustomer(id: string, customer: CreateCustomerDto): Promise<ApiResponse<Customer>> {
        return this.client.post<Customer>(`${this.endpoint}/${id}`, {
            body: customer,
        });
    }

    async findCustomer(id: string): Promise<ApiResponse<Customer>> {
        return this.client.get<Customer>(`${this.endpoint}/${id}`);
    }

    async findCustomerByPhone(phone: string): Promise<ApiResponse<Customer>> {
        return this.client.get<Customer>(`${this.endpoint}/validate/${phone}`);
    }

    async findCustomers(id: string): Promise<ApiResponse<Customer[]>> {
        return this.client.get<Customer[]>(`${this.endpoint}/all/${id}`);
    }

    async updateCustomer(id: string, customer: UpdateCustomerDto): Promise<ApiResponse<Customer>> {
        return this.client.patch<Customer>(`${this.endpoint}/${id}`, {
            body: customer,
        });
    }

    async deleteCustomer(id: string) {
        return this.client.delete<Customer>(`${this.endpoint}/${id}`);
    }
}