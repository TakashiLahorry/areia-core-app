import type { User } from "@/types/user";
import type { PanelFeatureKey } from "@/types/panel-permissions";

function isTenantAdmin(user: User | null | undefined): boolean {
  return user?.role === "tenant_admin" || !user?.role;
}

const ADMIN_ROUTE_ORDER: Array<{
  path: string;
  panel: PanelFeatureKey;
  requiresFinancialLicense?: boolean;
}> = [
  { path: "/admin", panel: "dashboard" },
  { path: "/admin/categorias", panel: "categories" },
  { path: "/admin/produtos", panel: "products" },
  { path: "/admin/clientes", panel: "clients" },
  { path: "/admin/pedidos", panel: "orders" },
  { path: "/admin/pdv", panel: "pdv" },
  { path: "/admin/pedidos/recebimento", panel: "payments" },
  { path: "/admin/recebimentos", panel: "receipts" },
  { path: "/admin/financeiro", panel: "finance", requiresFinancialLicense: true },
  { path: "/admin/configuracoes", panel: "settings" },
];

/** Primeira rota do painel que o usuário pode acessar (ex.: evita /admin em branco sem dashboard). */
export function getFirstAccessibleAdminPath(
  user: User | null | undefined,
  options: { hasFinancialLicense: boolean },
): string {
  if (!user) return "/admin";
  for (const entry of ADMIN_ROUTE_ORDER) {
    if (entry.requiresFinancialLicense && !options.hasFinancialLicense) {
      continue;
    }
    if (canViewPanelArea(user, entry.panel)) {
      return entry.path;
    }
  }
  return "/admin";
}

/** Área do painel exigida pela rota atual. */
export function pathToPanelFeature(pathname: string): PanelFeatureKey | null {
  if (pathname === "/admin" || pathname === "/admin/") return "dashboard";
  if (pathname.startsWith("/admin/categorias")) return "categories";
  if (pathname.startsWith("/admin/produtos")) return "products";
  if (pathname.startsWith("/admin/clientes")) return "clients";
  if (pathname.startsWith("/admin/pedidos/recebimento")) return "payments";
  if (pathname.startsWith("/admin/pedidos")) return "orders";
  if (pathname.startsWith("/admin/recebimentos")) return "receipts";
  if (pathname.startsWith("/admin/financeiro")) return "finance";
  if (pathname.startsWith("/admin/pdv")) return "pdv";
  if (pathname.startsWith("/admin/configuracoes")) return "settings";
  return null;
}

export function canViewPanelArea(
  user: User | null | undefined,
  key: PanelFeatureKey,
): boolean {
  if (!user) return false;
  if (isTenantAdmin(user)) return true;
  const p = user.panelPermissions;
  if (!p || Object.keys(p).length === 0) {
    return key === "dashboard";
  }
  return p[key]?.view === true;
}
