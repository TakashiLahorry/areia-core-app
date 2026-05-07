import type { License } from "./license";

export interface Tenant {
    id: string;
    name: string;
    document: string;
    segment: string;
    email: string;
    phone: string;
    active: boolean;
    license?: License | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateTenantDto extends Partial<Omit<Tenant, "id" | "createdAt" | "updatedAt">> { }
export interface UpdateTenantDto extends CreateTenantDto { }