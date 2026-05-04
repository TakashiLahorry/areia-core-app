import type { Tenant } from "@/types";
import type { Store } from "@/types/store";
import type { LegacyBrandTheme, PaletteTheme, StoreTheme, ThemeColors, ThemePaletteName } from "@/types/theme";
import { THEME_PALETTES } from "@/types/theme";

const STORAGE_PREFIX = "catalogo:tenant-theme:";

type TenantTheme = Tenant["theme"] | StoreTheme;

function isLegacyTheme(theme: unknown): theme is LegacyBrandTheme {
  if (!theme || typeof theme !== "object") return false;
  const candidate = theme as LegacyBrandTheme;
  return (
    typeof candidate.h === "number" &&
    typeof candidate.s === "number" &&
    typeof candidate.l === "number"
  );
}

function isPaletteTheme(theme: unknown): theme is PaletteTheme {
  if (!theme || typeof theme !== "object") return false;
  const candidate = theme as PaletteTheme;
  return typeof candidate.palette === "string" && !!candidate.colors;
}

function normalizeTheme(theme: unknown): StoreTheme | undefined {
  if (isLegacyTheme(theme)) return theme;
  if (isPaletteTheme(theme)) return theme;
  return undefined;
}

function hexToHslTriplet(hex: string): string | null {
  const sanitized = hex.trim().replace("#", "");
  if (![3, 6].includes(sanitized.length)) return null;

  const normalized =
    sanitized.length === 3
      ? sanitized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : sanitized;

  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }

  const hDeg = Math.round((h * 60 + 360) % 360);
  const sPct = Math.round(s * 100);
  const lPct = Math.round(l * 100);
  return `${hDeg} ${sPct}% ${lPct}%`;
}

function applyPaletteVariables(colors: ThemeColors) {
  const root = document.documentElement;
  const cssMap: Record<string, string> = {
    "--background": colors.background,
    "--foreground": colors.foreground,
    "--card": colors.card,
    "--card-foreground": colors.cardForeground,
    "--popover": colors.popover,
    "--popover-foreground": colors.popoverForeground,
    "--primary": colors.primary,
    "--primary-foreground": colors.primaryForeground,
    "--secondary": colors.secondary,
    "--secondary-foreground": colors.secondaryForeground,
    "--muted": colors.muted,
    "--muted-foreground": colors.mutedForeground,
    "--accent": colors.accent,
    "--accent-foreground": colors.accentForeground,
    "--destructive": colors.destructive,
    "--destructive-foreground": colors.destructiveForeground,
    "--success": colors.success,
    "--warning": colors.warning,
    "--border": colors.border,
    "--input": colors.input,
    "--ring": colors.ring,
    "--sidebar-background": colors.sidebarBackground,
    "--sidebar-foreground": colors.sidebarForeground,
    "--sidebar-primary": colors.sidebarPrimary,
    "--sidebar-primary-foreground": colors.sidebarPrimaryForeground,
    "--sidebar-accent": colors.sidebarAccent,
    "--sidebar-accent-foreground": colors.sidebarAccentForeground,
    "--sidebar-border": colors.sidebarBorder,
  };

  Object.entries(cssMap).forEach(([cssVar, hex]) => {
    const hsl = hexToHslTriplet(hex);
    if (hsl) root.style.setProperty(cssVar, hsl);
  });

  const brand = hexToHslTriplet(colors.primary);
  if (brand) {
    const [h, s, l] = brand.split(" ");
    root.style.setProperty("--brand-h", h);
    root.style.setProperty("--brand-s", s);
    root.style.setProperty("--brand-l", l);
  }
}

export function getTenantTheme(tenant: Tenant): TenantTheme {
  if (typeof window === "undefined") return tenant.theme;
  const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${tenant.id}`);
  if (!raw) return tenant.theme;

  try {
    const parsed = JSON.parse(raw);
    const normalized = normalizeTheme(parsed);
    if (normalized) return normalized as TenantTheme;
  } catch {
    return tenant.theme;
  }

  return tenant.theme;
}

function looksLikeThemeColors(obj: unknown): obj is ThemeColors {
  return !!obj && typeof obj === "object" && "primary" in (obj as object);
}

/** Tema efetivo no admin: prioriza paleta salva em `store.config`, depois localStorage, depois `store.theme`. */
export function resolveThemeForStore(store: Store): TenantTheme {
  const cfgPalette = store.config?.themePalette;
  if (cfgPalette && cfgPalette in THEME_PALETTES) {
    const name = cfgPalette as ThemePaletteName;
    const fromCfg = store.config?.themeColors;
    const colors = looksLikeThemeColors(fromCfg) ? fromCfg : THEME_PALETTES[name].colors;
    return { palette: name, colors };
  }

  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${store.id}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const normalized = normalizeTheme(parsed);
        if (normalized) return normalized as TenantTheme;
      } catch {
        /* ignore */
      }
    }
  }

  const fallback = store.theme;
  if (fallback) return fallback as TenantTheme;
  return { palette: "light", colors: THEME_PALETTES.light.colors };
}

export function saveTenantTheme(tenantId: string, theme: TenantTheme) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${STORAGE_PREFIX}${tenantId}`, JSON.stringify(theme));
}

export function applyThemeVariables(theme: TenantTheme) {
  if (typeof window === "undefined") return;
  if (isLegacyTheme(theme)) {
    const root = document.documentElement;
    root.style.setProperty("--brand-h", String(theme.h));
    root.style.setProperty("--brand-s", `${theme.s}%`);
    root.style.setProperty("--brand-l", `${theme.l}%`);
    return;
  }

  if (isPaletteTheme(theme)) {
    const colors = theme.colors ?? THEME_PALETTES[theme.palette]?.colors;
    if (colors) applyPaletteVariables(colors);
  }
}
