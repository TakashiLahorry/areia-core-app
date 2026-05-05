export interface LegacyBrandTheme {
  h: number;
  s: number;
  l: number;
}

export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  success: string;
  warning: string;
  border: string;
  input: string;
  ring: string;
  sidebarBackground: string;
  sidebarForeground: string;
  sidebarPrimary: string;
  sidebarPrimaryForeground: string;
  sidebarAccent: string;
  sidebarAccentForeground: string;
  sidebarBorder: string;
}

export interface PaletteTheme {
  palette: ThemePaletteName;
  colors: ThemeColors;
}

export type StoreTheme = LegacyBrandTheme | PaletteTheme;

export type ThemePaletteName = "light" | "sunset" | "forest" | "violet";

export const THEME_PALETTES: Record<ThemePaletteName, { label: string; colors: ThemeColors }> = {
  light: {
    label: "Light",
    colors: {
      background: "#F2F5FB",
      foreground: "#132036",
      card: "#FFFFFF",
      cardForeground: "#132036",
      popover: "#FFFFFF",
      popoverForeground: "#132036",
      primary: "#2563EB",
      primaryForeground: "#FFFFFF",
      secondary: "#E8EDF8",
      secondaryForeground: "#32445F",
      muted: "#E8EDF8",
      mutedForeground: "#7A889C",
      accent: "#0EA5E9",
      accentForeground: "#FFFFFF",
      destructive: "#DC2626",
      destructiveForeground: "#FFFFFF",
      success: "#16A34A",
      warning: "#D97706",
      border: "#D9E2F1",
      input: "#D9E2F1",
      ring: "#2563EB",
      sidebarBackground: "#FFFFFF",
      sidebarForeground: "#32445F",
      sidebarPrimary: "#2563EB",
      sidebarPrimaryForeground: "#FFFFFF",
      sidebarAccent: "#F8FAFF",
      sidebarAccentForeground: "#132036",
      sidebarBorder: "#D9E2F1",
    },
  },
  sunset: {
    label: "Sunset",
    colors: {
      background: "#FFF7F2",
      foreground: "#2B1A14",
      card: "#FFFFFF",
      cardForeground: "#2B1A14",
      popover: "#FFFFFF",
      popoverForeground: "#2B1A14",
      primary: "#EA580C",
      primaryForeground: "#FFFFFF",
      secondary: "#FCE7DA",
      secondaryForeground: "#6A3A22",
      muted: "#FDECDD",
      mutedForeground: "#946349",
      accent: "#FB923C",
      accentForeground: "#FFFFFF",
      destructive: "#B91C1C",
      destructiveForeground: "#FFFFFF",
      success: "#15803D",
      warning: "#D97706",
      border: "#F7D8C2",
      input: "#F7D8C2",
      ring: "#EA580C",
      sidebarBackground: "#FFFFFF",
      sidebarForeground: "#6A3A22",
      sidebarPrimary: "#EA580C",
      sidebarPrimaryForeground: "#FFFFFF",
      sidebarAccent: "#FFF1E6",
      sidebarAccentForeground: "#2B1A14",
      sidebarBorder: "#F7D8C2",
    },
  },
  forest: {
    label: "Forest",
    colors: {
      background: "#F3FAF6",
      foreground: "#143124",
      card: "#FFFFFF",
      cardForeground: "#143124",
      popover: "#FFFFFF",
      popoverForeground: "#143124",
      primary: "#15803D",
      primaryForeground: "#FFFFFF",
      secondary: "#DCF2E5",
      secondaryForeground: "#24523C",
      muted: "#E6F5EC",
      mutedForeground: "#5F7F6C",
      accent: "#0E9F6E",
      accentForeground: "#FFFFFF",
      destructive: "#B91C1C",
      destructiveForeground: "#FFFFFF",
      success: "#16A34A",
      warning: "#D97706",
      border: "#CFE9D9",
      input: "#CFE9D9",
      ring: "#15803D",
      sidebarBackground: "#FFFFFF",
      sidebarForeground: "#24523C",
      sidebarPrimary: "#15803D",
      sidebarPrimaryForeground: "#FFFFFF",
      sidebarAccent: "#ECF8F0",
      sidebarAccentForeground: "#143124",
      sidebarBorder: "#CFE9D9",
    },
  },
  violet: {
    label: "Violet",
    colors: {
      background: "#F6F3FF",
      foreground: "#24193A",
      card: "#FFFFFF",
      cardForeground: "#24193A",
      popover: "#FFFFFF",
      popoverForeground: "#24193A",
      primary: "#6D28D9",
      primaryForeground: "#FFFFFF",
      secondary: "#E9E1FF",
      secondaryForeground: "#4B2C8E",
      muted: "#F0EAFF",
      mutedForeground: "#7A67A8",
      accent: "#8B5CF6",
      accentForeground: "#FFFFFF",
      destructive: "#B91C1C",
      destructiveForeground: "#FFFFFF",
      success: "#16A34A",
      warning: "#D97706",
      border: "#DED3FF",
      input: "#DED3FF",
      ring: "#6D28D9",
      sidebarBackground: "#FFFFFF",
      sidebarForeground: "#4B2C8E",
      sidebarPrimary: "#6D28D9",
      sidebarPrimaryForeground: "#FFFFFF",
      sidebarAccent: "#F5F1FF",
      sidebarAccentForeground: "#24193A",
      sidebarBorder: "#DED3FF",
    },
  },
};

/** Objeto JSON puro (enumerável) para enviar no PATCH; evita referências compartilhadas. */
export function themeColorsFromPalette(palette: ThemePaletteName): ThemeColors {
  return JSON.parse(JSON.stringify(THEME_PALETTES[palette].colors)) as ThemeColors;
}

/**
 * True só se todas as chaves de `ThemeColors` existirem com string não vazia.
 * Importante: `{}` ou `{ primary: "#fff" }` no banco retornam false (evita tratar como persistido).
 */
export function isPersistedThemeColors(obj: unknown): obj is ThemeColors {
  if (!obj || typeof obj !== "object") return false;
  const o = obj as Record<string, unknown>;
  const keys = Object.keys(THEME_PALETTES.light.colors) as (keyof ThemeColors)[];
  for (const k of keys) {
    const v = o[k as string];
    if (typeof v !== "string" || v.trim().length === 0) return false;
  }
  return true;
}
