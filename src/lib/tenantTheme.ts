import type { Tenant } from "@/types";

const STORAGE_PREFIX = "catalogo:tenant-theme:";

type TenantTheme = Tenant["theme"];

export function getTenantTheme(tenant: Tenant): TenantTheme {
  if (typeof window === "undefined") return tenant.theme;
  const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${tenant.id}`);
  if (!raw) return tenant.theme;

  try {
    const parsed = JSON.parse(raw) as Partial<TenantTheme>;
    if (
      typeof parsed.h === "number" &&
      typeof parsed.s === "number" &&
      typeof parsed.l === "number"
    ) {
      return { h: parsed.h, s: parsed.s, l: parsed.l };
    }
  } catch {
    return tenant.theme;
  }

  return tenant.theme;
}

export function saveTenantTheme(tenantId: string, theme: TenantTheme) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${STORAGE_PREFIX}${tenantId}`, JSON.stringify(theme));
}

export function applyThemeVariables(theme: TenantTheme) {
  if (typeof window === "undefined") return;
  if (!theme || typeof theme.h !== "number") return; // Ignora se theme for inválido
  
  const root = document.documentElement;
  root.style.setProperty("--brand-h", String(theme.h));
  root.style.setProperty("--brand-s", `${theme.s}%`);
  root.style.setProperty("--brand-l", `${theme.l}%`);
}
