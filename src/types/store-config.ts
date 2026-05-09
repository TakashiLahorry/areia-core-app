import { Store } from "./store";
import { ThemePaletteName, ThemeColors } from "./theme";

export interface StoreConfig {
    id: string;
    store: Store;
    preferStoreDefaultCustomer: boolean;
    onlyStoreCustomers: boolean;
    themePalette?: ThemePaletteName;
    themeColors?: ThemeColors;
    evolutionInstanceName?: string;
    evolutionInstanceId?: string;
    evolutionInstanceStatus?: string;
    pixKey?: string;
    interest: number;
    fine: number;
    mpAccessToken?: string;
    mpPublicKey?: string;
}

export interface CreateStoreConfigDto extends Partial<Omit<StoreConfig, "id" | "store" | "createdAt" | "updatedAt">> { }
export interface UpdateStoreConfigDto extends CreateStoreConfigDto { }