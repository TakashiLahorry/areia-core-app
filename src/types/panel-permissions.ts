export type PanelAction = "view" | "create" | "edit" | "delete";

export type PanelFeatureKey =
  | "dashboard"
  | "categories"
  | "products"
  | "clients"
  | "orders"
  | "pdv"
  | "finance"
  | "payments"
  | "receipts"
  | "settings";

export type PanelPermissions = Partial<
  Record<PanelFeatureKey, Partial<Record<PanelAction, boolean>>>
>;

export const PANEL_FEATURE_META: Array<{
  key: PanelFeatureKey;
  label: string;
}> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "categories", label: "Categorias" },
  { key: "products", label: "Produtos" },
  { key: "clients", label: "Clientes" },
  { key: "orders", label: "Pedidos" },
  { key: "pdv", label: "PDV" },
  { key: "finance", label: "Financeiro" },
  { key: "payments", label: "Recebimento de pedido" },
  { key: "receipts", label: "Recebimentos" },
  { key: "settings", label: "Configurações" },
];

export type UserRole = "tenant_admin" | "store_user";
