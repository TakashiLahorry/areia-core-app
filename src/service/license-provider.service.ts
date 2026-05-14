import { License } from "@/types/license";
import { apiClient } from "./api";

export interface LicenseValidationData {
  valid: boolean;
  reason?: string;
}

export interface LicenseActivationRequest {
  activationCode: string;
  document: string;
}

export const licenseProviderService = {
  async validateLicense(documentNumbersOnly: string): Promise<LicenseValidationData> {
    const res = await apiClient.get<LicenseValidationData>("/license/public/validate", {
      params: { document: documentNumbersOnly },
    });
    return res.data as LicenseValidationData;
  },

  async activateLicense(payload: LicenseActivationRequest): Promise<License> {
    const res = await apiClient.post<License>("/license/public/activate", {
      body: payload,
    });
    return res.data as License;
  },
};
