import { Tenant } from "./tenant";

export enum LicenseType {
    TRIAL = "trial",
    DEFAULT = "default",
    BUSINESS = "business",
    PREMIUM = "premium",
}

export const LICENSE_CONFIG: Record<LicenseType, { durationDays: number }> = {
    [LicenseType.TRIAL]: { durationDays: 7, },
    [LicenseType.DEFAULT]: { durationDays: 30 },
    [LicenseType.BUSINESS]: { durationDays: 60 },
    [LicenseType.PREMIUM]: { durationDays: 90 },
};

export interface LicenseFeatures {
    financial: boolean;
    whatsapp: boolean;
    mercadopago?: boolean;
    multiStore?: boolean;
    maxStores?: number;
}

export interface License {
    id: string | number;
    tenant?: Tenant;
    licenseType: LicenseType;
    activationUsed: boolean;
    features: LicenseFeatures;
    startDate: Date;
    expirationDate: Date;
    extraDays: number;
    activatedAt: Date | null;
    active: boolean;
    /** Preenchido pela API ao serializar a licença */
    daysRemaining?: number;
    effectiveExpirationDate?: Date | string;
}

export interface CreateLicenseDto extends Partial<Omit<License, "id" | "tenant">> { }