import type { PanelPermissions, UserRole } from "@/types/panel-permissions";

export interface User {
    id: string;
    name: string;
    email: string;
    accessCode?: string;
    tenant: string;
    active: boolean;
    changedPassword: boolean;
    role?: UserRole;
    storeId?: string | null;
    panelPermissions?: PanelPermissions | null;
}