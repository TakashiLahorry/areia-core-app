import { Store } from "./store";
import { ThemePaletteName, ThemeColors } from "./theme";

export interface StoreConfig {
    id: string;
    store: Store;
    licenseKey: string;
    licenseValid: boolean;
    licenceExpiryDate: Date;
    remainingLicenseDays: number;
    preferStoreDefaultCustomer: boolean;
    onlyStoreCustomers: boolean;
    themePalette?: ThemePaletteName;
    themeColors?: ThemeColors;
    evolutionInstanceName?: string;
    evolutionInstanceId?: string;
    evolutionInstanceStatus?: string;
    interest: number;
    fine: number;
}

export interface CreateStoreConfigDto extends Partial<Omit<StoreConfig, "id" | "store" | "createdAt" | "updatedAt">> { }
export interface UpdateStoreConfigDto extends CreateStoreConfigDto { }