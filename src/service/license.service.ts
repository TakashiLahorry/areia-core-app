import { CreateLicenseDto, License } from "@/types/license";
import { ApiClient, ApiResponse, CRUDService } from "./api";

export class LicenseService extends CRUDService<License> {
    constructor(client: ApiClient) {
        super(client, "/license");
    }

    async upsertLicense(id: string, license: CreateLicenseDto): Promise<ApiResponse<License>> {
        return this.client.post<License>(`${this.endpoint}/${id}`, {
            body: license,
        });
    }

    async findLicense(tenantId: string): Promise<ApiResponse<License>> {
        return this.client.get<License>(`${this.endpoint}/${tenantId}`);
    }

}