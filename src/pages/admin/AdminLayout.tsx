import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, ScanLine, Settings, ExternalLink, Bell, Search, LogOut, Tags, Users,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { applyThemeVariables, resolveThemeForStore } from "@/lib/tenantTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useStore } from "@/contexts/StoreContext";
import { storeConfigService } from "@/service";
import { THEME_PALETTES, isPersistedThemeColors, themeColorsFromPalette, type ThemePaletteName } from "@/types/theme";
import type { StoreConfig } from "@/types/store-config";

const nav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/categorias", label: "Categorias", icon: Tags },
  { to: "/admin/produtos", label: "Produtos", icon: Package },
  { to: "/admin/clientes", label: "Clientes", icon: Users },
  { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
  { to: "/admin/pdv", label: "PDV", icon: ScanLine },
];

export default function AdminLayout() {
  const { user, isLoading: authIsLoading, logout } = useAuth();
  const {
    store,
    isLoading: storeLoading,
    error: storeError,
    loadStoresByTenant,
    setStore,
  } = useStore();
  const loc = useLocation();
  const current = nav.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));

  useEffect(() => {
    if (!authIsLoading && user?.tenant) {
      loadStoresByTenant(user.tenant);
    }
  }, [user?.tenant, authIsLoading, loadStoresByTenant]);

  useEffect(() => {
    if (store) {
      applyThemeVariables(resolveThemeForStore(store));
    }
  }, [store]);

  /** Se `themeColors` ainda não estiver persistido no banco, grava paleta + objeto de cores (ex.: login com config vazia). */
  useEffect(() => {
    if (!store?.id) return;
    if (isPersistedThemeColors(store.config?.themeColors)) return;

    const palette: ThemePaletteName =
      store.config?.themePalette && store.config.themePalette in THEME_PALETTES
        ? store.config.themePalette
        : "light";
    const colors = themeColorsFromPalette(palette);

    let cancelled = false;
    void (async () => {
      try {
        const res = await storeConfigService.updateStoreConfig(store.id, {
          themePalette: palette,
          themeColors: colors,
        });
        if (cancelled || !res.data) return;
        setStore((prev) => {
          if (!prev || prev.id !== store.id) return prev;
          return {
            ...prev,
            config: {
              ...(prev.config as StoreConfig | undefined),
              ...res.data,
            } as StoreConfig,
          };
        });
      } catch (err) {
        console.error("Erro ao persistir cores do tema da loja:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store?.id, store?.config?.themeColors, setStore]);

  if (authIsLoading || storeLoading || !store) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span>{storeError ? `Erro: ${storeError}` : authIsLoading ? "Restaurando sessão..." : "Carregando loja..."}</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-secondary/30">
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-card border-r border-border sticky top-0 h-screen overflow-y-auto">
        <div className="h-16 px-5 flex items-center border-b border-border gap-2.5">
          <div className="h-8 w-8 rounded bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
            {store.logoUrl ? (
              <img src={store.logoUrl} alt={store.name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-semibold">{store.name.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-semibold truncate">{store.name}</h1>
          </div>
        </div>

        <nav className="px-3 pb-3 p-3  space-y-0.5 flex-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${isActive ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <Link to={`/loja/${store.slug}`} target="_blank" className="flex items-center justify-between rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors">
            <span>Ver loja pública</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted/60 transition-colors">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-foreground text-background text-xs font-semibold">{user?.name?.charAt(0).toUpperCase() || "U"}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">{user?.name}</span>
                  <span className="block text-[11px] text-muted-foreground truncate">{user?.email}</span>
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem>Conta</DropdownMenuItem>
              <DropdownMenuItem>
                <Link to="/admin/configuracoes" className="gap-2 flex-row items-center flex">
                  <Settings className="h-3.5 w-3.5" />
                  Configurações
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <button className="gap-2 flex-row items-center flex">
                  <LogOut className="h-3.5 w-full" onClick={logout} />
                  Sair
                </button>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-5 md:px-8 flex items-center gap-3 bg-card/70 backdrop-blur border-b border-border sticky top-0 z-30">
          <h1 className="text-base font-semibold tracking-tight">{current?.label ?? "Painel"}</h1>
          <div className="hidden sm:flex items-center gap-2 ml-auto max-w-sm w-full">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Buscar pedidos, produtos…" className="pl-8 h-9 bg-background" />
            </div>
          </div>
          <Button variant="ghost" size="icon" className="ml-auto sm:ml-0 h-9 w-9 relative" >
            <Bell className="h-4 w-4" />
            <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-destructive" />
          </Button>
        </header>
        <main className="flex-1 p-5 md:p-8 animate-in-fade">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
