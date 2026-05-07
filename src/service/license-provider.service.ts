import axios from "axios";
import { License } from "@/types/license";

interface ProviderEnvelope<T> {
  status: string;
  code: number;
  message: string;
  data: T;
}

export interface LicenseValidationData {
  valid: boolean;
  reason?: string;
}

export interface LicenseActivationRequest {
  activationCode: string;
  document: string;
}

const providerClient = axios.create({
  baseURL: import.meta.env.VITE_LICENSE_PROVIDER_URL || "http://localhost:3001",
  headers: {
    "Content-Type": "application/json",
  },
});

export const licenseProviderService = {
  async validateLicense(documentNumbersOnly: string): Promise<LicenseValidationData> {
    const response = await providerClient.get<ProviderEnvelope<LicenseValidationData>>(
      "/licenses/public/validate",
      {
        params: {
          document: documentNumbersOnly,
        },
      },
    );

    return response.data.data;
  },

  async activateLicense(payload: LicenseActivationRequest): Promise<License> {
    const response = await providerClient.post<ProviderEnvelope<License>>(
      "/licenses/public/activate",
      payload,
    );

    return response.data.data;
  },
};
