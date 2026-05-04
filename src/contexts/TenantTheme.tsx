import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Tenant } from "@/types";
import { getTenantTheme } from "@/lib/tenantTheme";

interface TenantThemeContextValue {
  tenant: Tenant;
}

const TenantThemeContext = createContext<TenantThemeContextValue | null>(null);

/**
 * Aplica o tema do tenant sobrescrevendo as variáveis CSS de brand
 * APENAS dentro do escopo do storefront. Não afeta o painel admin nem a landing.
 */
export function TenantThemeProvider({ tenant, children }: { tenant: Tenant; children: ReactNode }) {
  const resolvedTheme = getTenantTheme(tenant);
  const style = useMemo(
    () =>
      ("h" in resolvedTheme
        ? {
            "--brand-h": String(resolvedTheme.h),
            "--brand-s": `${resolvedTheme.s}%`,
            "--brand-l": `${resolvedTheme.l}%`,
          }
        : {}) as React.CSSProperties,
    [resolvedTheme]
  );

  return (
    <TenantThemeContext.Provider value={{ tenant }}>
      <div style={style} className="min-h-screen bg-background text-foreground">
        {children}
      </div>
    </TenantThemeContext.Provider>
  );
}

export function useTenant() {
  const ctx = useContext(TenantThemeContext);
  if (!ctx) throw new Error("useTenant deve estar dentro de TenantThemeProvider");
  return ctx.tenant;
}
