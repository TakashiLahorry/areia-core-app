import type { PanelPermissions, UserRole } from "@/types/panel-permissions";

export interface StoreUserDto {
  id: string;
  name: string;
  accessCode: string;
  email: string;
  active: boolean;
  changedPassword: boolean;
  role: UserRole;
  storeId: string | null;
  panelPermissions: PanelPermissions | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateStoreUserPayload {
  name: string;
  email: string;
  password?: string;
  role?: UserRole;
  storeId?: string;
  panelPermissions?: PanelPermissions | null;
  active?: boolean;
}

export interface UpdateStoreUserPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  storeId?: string;
  panelPermissions?: PanelPermissions | null;
  active?: boolean;
}
