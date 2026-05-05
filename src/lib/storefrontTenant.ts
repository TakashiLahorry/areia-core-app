import type { Tenant } from "@/types";
import type { Store } from "@/types/store";
import type { LegacyBrandTheme, StoreTheme } from "@/types/theme";

const DEFAULT_BANNER =
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&h=600&q=80";

function themeToTenantHsl(theme?: StoreTheme): { h: number; s: number; l: number } {
  if (theme && "h" in theme && typeof theme.h === "number") {
    const t = theme as LegacyBrandTheme;
    return { h: t.h, s: t.s, l: t.l };
  }
  return { h: 217, s: 33, l: 22 };
}

export function storeToStorefrontTenant(store: Store): Tenant {
  return {
    id: store.id,
    slug: store.slug,
    name: store.name,
    logo: store.logoUrl?.trim() ? store.logoUrl : store.name.charAt(0).toUpperCase(),
    banner: store.coverImageUrl?.trim() ? store.coverImageUrl : DEFAULT_BANNER,
    description: store.description ?? "",
    theme: themeToTenantHsl(store.theme),
    status: store.open ? "open" : "closed",
    hours: store.openingHours?.trim() ? store.openingHours : "Horário a combinar",
    plan: "growth",
    createdAt: store.createdAt ? String(store.createdAt) : "",
    ownerEmail: store.email ?? "",
    stats: { revenue30d: 0, orders30d: 0, products: 0 },
  };
}

export function isLogoImageUrl(logo: string): boolean {
  return /^https?:\/\//i.test(logo) || logo.startsWith("/") || logo.startsWith("data:");
}
