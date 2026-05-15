import { Store } from "./store";
import { ThemePaletteName, ThemeColors } from "./theme";

export type PrintTemplateModel = "a4" | "reduced";

export interface StoreConfig {
    id: string;
    store: Store;
    preferStoreDefaultCustomer: boolean;
    onlyStoreCustomers: boolean;
    /** Catálogo: permite entrega com frete (além da retirada na loja). */
    offersDelivery?: boolean;
    /** Som no painel ao chegar pedido online. */
    storefrontNewOrderSound?: boolean;
    templateOrderModel?: PrintTemplateModel;
    templateReceiptModel?: PrintTemplateModel;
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