import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, ScanLine, Settings, ExternalLink, Bell, Search, LogOut, Tags, Users, Command, MessageCircle, Minimize2, Send, Loader2, PanelLeftClose, PanelLeftOpen,
  Landmark, Menu, ChevronDown, Store as StoreIcon,
} from "lucide-react";
import StoreSwitchLoadingOverlay from "@/components/StoreSwitchLoadingOverlay";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { applyThemeVariables, resolveThemeForStore } from "@/lib/tenantTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useStore } from "@/contexts/StoreContext";
import { useLicense } from "@/contexts/LicenseContext";
import { customerService, orderService, productService, storeConfigService } from "@/service";
import { THEME_PALETTES, isPersistedThemeColors, themeColorsFromPalette, type ThemePaletteName } from "@/types/theme";
import type { StoreConfig } from "@/types/store-config";
import { toast } from "sonner";
import { LicenseActivationGate } from "@/components/license/LicenseActivationGate";
import { TenantBlockedGate } from "@/components/access/TenantBlockedGate";
import { Textarea } from "@/components/ui/textarea";
import { digitsOnly } from "@/lib/brazil-contact";
import { isStoreEvolutionWhatsappRelayReady } from "@/lib/storefront-order-platform-notify";
import { AuthService } from "@/service/auth.service";
import { apiClient } from "@/service/api";
import { canViewPanelArea, getFirstAccessibleAdminPath, pathToPanelFeature } from "@/lib/panel-access";
import type { PanelFeatureKey } from "@/types/panel-permissions";
import { OrderChannel } from "@/types/order";

const nav: Array<{
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  panel: PanelFeatureKey;
  licenseFeature?: "financial";
}> = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true, panel: "dashboard" },
    { to: "/admin/categorias", label: "Categorias", icon: Tags, panel: "categories" },
    { to: "/admin/produtos", label: "Produtos", icon: Package, panel: "products" },
    { to: "/admin/clientes", label: "Clientes", icon: Users, panel: "clients" },
    { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart, panel: "orders" },
    { to: "/admin/pdv", label: "PDV", icon: ScanLine, panel: "pdv" },
    {
      to: "/admin/financeiro",
      label: "Financeiro",
      icon: Landmark,
      panel: "finance",
      licenseFeature: "financial",
    },
  ];

type AdminSidebarContentProps = {
  store: NonNullable<ReturnType<typeof useStore>["store"]>;
  stores: ReturnType<typeof useStore>["stores"];
  user: NonNullable<ReturnType<typeof useAuth>["user"]>;
  navItems: typeof nav;
  collapsed: boolean;
  showStoreSwitcher: boolean;
  onSelectStore: (storeId: string) => void;
  onNavigate?: () => void;
  onLogout: () => void;
};

function AdminSidebarContent({
  store,
  stores,
  user,
  navItems,
  collapsed,
  showStoreSwitcher,
  onSelectStore,
  onNavigate,
  onLogout,
}: AdminSidebarContentProps) {
  return (
    <>
      <div className="px-4 pt-5 pb-4 flex items-center gap-3 border-b border-border/60">
        <div className="h-11 w-11 rounded-2xl border border-border/60 bg-secondary/80 flex items-center justify-center shrink-0 overflow-hidden">
          {store.logoUrl ? (
            <img src={store.logoUrl} alt={store.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-semibold">{store.name.charAt(0).toUpperCase()}</span>
          )}
        </div>
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Loja</p>
            {showStoreSwitcher ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-1 text-sm font-semibold truncate tracking-tight text-left hover:opacity-80"
                  >
                    <span className="truncate">{store.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56 max-h-64 overflow-y-auto">
                  {stores.map((s) => (
                    <DropdownMenuItem
                      key={s.id}
                      onSelect={() => onSelectStore(s.id)}
                      className={s.id === store.id ? "font-medium" : undefined}
                    >
                      <StoreIcon className="h-3.5 w-3.5 mr-2 shrink-0" />
                      <span className="truncate">{s.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <h1 className="text-sm font-semibold truncate tracking-tight">{store.name}</h1>
            )}
          </div>
        ) : null}
      </div>

      <nav className="px-2.5 py-4 space-y-1 flex-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center ${collapsed ? "justify-center" : "gap-2.5"} rounded-full px-3 py-2 text-sm transition-colors ${isActive ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              }`
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed ? item.label : null}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 pt-2 border-t border-border/60 space-y-2">
        <Link
          to={`/loja/${store.slug}`}
          target="_blank"
          onClick={onNavigate}
          className={`flex items-center rounded-full border border-border/50 bg-background/50 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:border-border transition-colors ${collapsed ? "justify-center" : "justify-between"}`}
          title={collapsed ? "Ver loja pública" : undefined}
        >
          {!collapsed ? <span>Ver loja pública</span> : null}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={`w-full flex items-center rounded-full px-2 py-1.5 text-left hover:bg-muted/60 transition-colors border border-transparent hover:border-border/50 ${collapsed ? "justify-center" : "gap-2.5"}`}
              title={collapsed ? "Conta" : undefined}
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-foreground text-background text-xs font-semibold">{user?.name?.charAt(0).toUpperCase() || "U"}</span>
              {!collapsed ? (
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">{user?.name}</span>
                  <span className="block text-[11px] text-muted-foreground truncate">{user?.email}</span>
                </span>
              ) : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem>Conta</DropdownMenuItem>
            <DropdownMenuItem>
              <Link to="/admin/configuracoes" className="gap-2 flex-row items-center flex" onClick={onNavigate}>
                <Settings className="h-3.5 w-3.5" />
                Configurações
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                onLogout();
              }}
              className="gap-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

export default function AdminLayout() {
  const supportWhatsapp = import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER;
  
  const { user, isLoading: authIsLoading, logout } = useAuth();
  const { isLoading: licenseLoading, isValid: isLicenseValid, hasFeature } = useLicense();
  const {
    store,
    stores,
    isLoading: storeLoading,
    isSwitching,
    error: storeError,
    loadStoresByTenant,
    selectStore,
    setStore,
  } = useStore();
  const navigate = useNavigate();
  const loc = useLocation();
  const navItems = useMemo(
    () =>
      nav.filter((item) => {
        if (item.licenseFeature === "financial" && !hasFeature("financial")) {
          return false;
        }
        return canViewPanelArea(user, item.panel);
      }),
    [hasFeature, user],
  );
  const current = navItems.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));
  const [globalSearch, setGlobalSearch] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [allOrders, setAllOrders] = useState<Array<{ id: string; code: string; customerName: string }>>([]);
  const [allProducts, setAllProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [allCustomers, setAllCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [searchLoaded, setSearchLoaded] = useState(false);
  const [supportMinimized, setSupportMinimized] = useState(true);
  const [supportMessage, setSupportMessage] = useState("");
  const [supportSending, setSupportSending] = useState(false);
  const authService = useMemo(() => new AuthService(apiClient), []);
  const [showForcePasswordModal, setShowForcePasswordModal] = useState(false);
  const [resetAccessCode, setResetAccessCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);
  const [isRequestingResetCode, setIsRequestingResetCode] = useState(false);
  const [isConfirmingPasswordReset, setIsConfirmingPasswordReset] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem("admin:sidebar:collapsed") === "1");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState<{
    name: string;
    logoUrl?: string;
  } | null>(null);

  useEffect(() => {
    localStorage.setItem("admin:sidebar:collapsed", sidebarCollapsed ? "1" : "0");
  }, [sidebarCollapsed]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [loc.pathname]);

  const isTenantAdmin = user?.role === "tenant_admin" || !user?.role;

  useEffect(() => {
    if (!authIsLoading && user?.tenant) {
      void loadStoresByTenant(user.tenant, {
        preferredStoreId: isTenantAdmin ? undefined : user.storeId ?? undefined,
        restrictToStoreId: isTenantAdmin ? undefined : user.storeId ?? undefined,
      });
    }
  }, [user?.tenant, user?.storeId, user?.role, authIsLoading, loadStoresByTenant, isTenantAdmin]);

  useEffect(() => {
    setSearchLoaded(false);
  }, [store?.id]);

  const showStoreSwitcher =
    isTenantAdmin && hasFeature("multiStore") && stores.length > 1;

  const handleSelectStore = async (storeId: string) => {
    const target = stores.find((s) => s.id === storeId);
    if (!target || target.id === store?.id) return;

    setSwitchTarget({ name: target.name, logoUrl: target.logoUrl });
    try {
      await selectStore(storeId);
    } catch {
      toast.error("Não foi possível trocar de loja.");
    } finally {
      window.setTimeout(() => setSwitchTarget(null), 80);
    }
  };

  useEffect(() => {
    if (store) {
      applyThemeVariables(resolveThemeForStore(store));
    }
  }, [store]);

  useEffect(() => {
    if (!authIsLoading && !licenseLoading && isLicenseValid && user && !user.changedPassword) {
      setShowForcePasswordModal(true);
      setResetAccessCode(localStorage.getItem("last_access_code") || "");
      return;
    }

    setShowForcePasswordModal(false);
  }, [authIsLoading, isLicenseValid, licenseLoading, user]);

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

  function playStorefrontNewOrderBeep() {
    try {
      const ACtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!ACtx) return;
      const ctx = new ACtx();
      const gain = ctx.createGain();
      gain.connect(ctx.destination);

      const playTone = (offsetSec: number, freqHz: number, durationSec: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.connect(g);
        g.connect(gain);
        osc.type = "triangle";
        osc.frequency.value = freqHz;
        const t0 = ctx.currentTime + offsetSec;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
        osc.start(t0);
        osc.stop(t0 + durationSec + 0.03);
      };

      gain.gain.value = 1;
      playTone(0, 784, 0.52);
      playTone(0.4, 1046, 0.58);

      window.setTimeout(() => {
        void ctx.close();
      }, 1650);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (!store?.id || !user) return;
    if (store.config?.storefrontNewOrderSound === false) return;

    const seen = new Set<string>();
    let bootstrapped = false;
    let cancelled = false;

    const tick = async () => {
      try {
        const res = await orderService.findOrders(store.id);
        const online = (res.data ?? []).filter((o) => o.channel === OrderChannel.ONLINE);
        if (!bootstrapped) {
          online.forEach((o) => seen.add(o.id));
          bootstrapped = true;
          return;
        }
        for (const o of online) {
          if (!seen.has(o.id)) {
            seen.add(o.id);
            playStorefrontNewOrderBeep();
            break;
          }
        }
      } catch {
        /* ignore */
      }
    };

    void tick();
    const intervalId = window.setInterval(() => {
      if (!cancelled) void tick();
    }, 34_000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [store?.id, store?.config?.storefrontNewOrderSound, user]);

  const loadSearchData = async () => {
    if (!store?.id || searchLoaded) return;
    try {
      const [ordersRes, productsRes, customersRes] = await Promise.all([
        orderService.findOrders(store.id),
        productService.findProducts(store.id),
        customerService.findCustomers(store.id),
      ]);
      setAllOrders((ordersRes.data ?? []).map((o) => ({
        id: o.id,
        code: o.code,
        customerName: o.customer?.name ?? "Sem cliente",
      })));
      setAllProducts((productsRes.data ?? []).map((p) => ({ id: p.id, name: p.name })));
      setAllCustomers((customersRes.data ?? []).map((c) => ({ id: c.id, name: c.name })));
      setSearchLoaded(true);
    } catch {
      toast.error("Nao foi possivel carregar a busca rapida.");
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
        void loadSearchData();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [store?.id, searchLoaded]);

  const filteredOrders = useMemo(() => {
    const term = commandQuery.trim().toLowerCase();
    if (!term) return allOrders.slice(0, 6);
    return allOrders
      .filter((o) => o.code.toLowerCase().includes(term) || o.customerName.toLowerCase().includes(term))
      .slice(0, 8);
  }, [allOrders, commandQuery]);

  const filteredProducts = useMemo(() => {
    const term = commandQuery.trim().toLowerCase();
    if (!term) return allProducts.slice(0, 5);
    return allProducts
      .filter((p) => p.name.toLowerCase().includes(term))
      .slice(0, 8);
  }, [allProducts, commandQuery]);

  const filteredCustomers = useMemo(() => {
    const term = commandQuery.trim().toLowerCase();
    if (!term) return allCustomers.slice(0, 5);
    return allCustomers
      .filter((c) => c.name.toLowerCase().includes(term))
      .slice(0, 8);
  }, [allCustomers, commandQuery]);

  const closeAndGo = (to: string) => {
    setCommandOpen(false);
    setGlobalSearch("");
    setCommandQuery("");
    navigate(to);
  };

  const supportSendViaStoreEvolution = useMemo(
    () =>
      !!store &&
      hasFeature("whatsapp") &&
      isStoreEvolutionWhatsappRelayReady({
        storeEvolutionInstanceId: store.config?.evolutionInstanceId,
        storeEvolutionStatus: store.config?.evolutionInstanceStatus,
        storeIntegrationWhatsApp: store.whatsAppNumber,
      }),
    [
      store,
      hasFeature,
      store?.config?.evolutionInstanceId,
      store?.config?.evolutionInstanceStatus,
      store?.whatsAppNumber,
    ],
  );

  const handleContactSupport = async () => {
    const trimmedMessage = supportMessage.trim();
    if (!trimmedMessage) {
      toast.error("Digite uma mensagem curta para o suporte.");
      return;
    }
    if (!store?.id) {
      toast.error("Selecione uma loja antes de contatar o suporte.");
      return;
    }
    if (!supportWhatsapp?.trim()) {
      toast.error("Número de suporte não configurado.");
      return;
    }

    const targetNumber = digitsOnly(supportWhatsapp);
    if (!targetNumber) {
      toast.error("Número de suporte inválido.");
      return;
    }
    try {
      setSupportSending(true);
      await apiClient.post(`/stores/${store.id}/messaging/support-ticket`, {
        body: {
          message: trimmedMessage,
          preferStoreWhatsappInstance: supportSendViaStoreEvolution,
        },
      });
      setSupportMessage("");
      setSupportMinimized(true);
      toast.success("Mensagem enviada ao suporte.");
    } catch (error) {
      console.error(error);
      toast.error("Falha ao enviar mensagem para o suporte.");
    } finally {
      setSupportSending(false);
    }
  };

  const handleRequestResetCode = async () => {
    const normalizedAccessCode = resetAccessCode.trim();
    if (!normalizedAccessCode) {
      toast.error("Informe o codigo de acesso para receber o codigo de recuperacao.");
      return;
    }

    setIsRequestingResetCode(true);
    try {
      await authService.requestPasswordReset({
        accessCode: normalizedAccessCode,
      });
      setRecoverySent(true);
      toast.success("Codigo de recuperacao enviado para o email cadastrado.");
    } catch (error) {
      console.error(error);
      toast.error("Nao foi possivel enviar o codigo de recuperacao.");
    } finally {
      setIsRequestingResetCode(false);
    }
  };

  const handleConfirmForcedPasswordReset = async () => {
    const normalizedAccessCode = resetAccessCode.trim();
    const normalizedRecoveryCode = recoveryCode.trim();
    const normalizedPassword = newPassword.trim();

    if (!normalizedAccessCode || !normalizedRecoveryCode || !normalizedPassword) {
      toast.error("Preencha codigo de acesso, codigo de recuperacao e nova senha.");
      return;
    }

    setIsConfirmingPasswordReset(true);
    try {
      await authService.confirmPasswordReset({
        accessCode: normalizedAccessCode,
        recoveryCode: normalizedRecoveryCode,
        newPassword: normalizedPassword,
      });
      toast.success("Senha atualizada com sucesso. Voce sera deslogado para entrar novamente.");
      localStorage.setItem("last_access_code", normalizedAccessCode);
      setShowForcePasswordModal(false);
      logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error(error);
      toast.error("Nao foi possivel atualizar sua senha agora.");
    } finally {
      setIsConfirmingPasswordReset(false);
    }
  };

  if (authIsLoading || storeLoading || !store) {
    return (
      <div className="admin-shell flex h-screen items-center justify-center bg-background text-foreground">
        <span>{storeError ? `Erro: ${storeError}` : authIsLoading ? "Restaurando sessão..." : "Carregando loja..."}</span>
      </div>
    );
  }

  if (!store.tenant?.active) {
    return <TenantBlockedGate storeName={store.name} />;
  }

  if (licenseLoading) {
    return (
      <div className="admin-shell flex h-screen items-center justify-center bg-background text-foreground">
        <span>Validando licença da loja...</span>
      </div>
    );
  }

  if (!isLicenseValid) {
    return <LicenseActivationGate />;
  }

  const firstAccessiblePath = getFirstAccessibleAdminPath(user, {
    hasFinancialLicense: hasFeature("financial"),
  });

  if (
    user
    && (loc.pathname === "/admin" || loc.pathname === "/admin/")
    && !canViewPanelArea(user, "dashboard")
  ) {
    return <Navigate to={firstAccessiblePath} replace />;
  }

  const requiredPanel = pathToPanelFeature(loc.pathname);
  if (requiredPanel && user && !canViewPanelArea(user, requiredPanel)) {
    return <Navigate to={firstAccessiblePath} replace />;
  }

  return (
    <div className="admin-shell min-h-screen flex gap-4 md:gap-6 bg-background p-4 pb-28 md:p-6 md:pb-6 relative">
      <StoreSwitchLoadingOverlay
        active={isSwitching || !!switchTarget}
        storeName={switchTarget?.name ?? store?.name}
        logoUrl={switchTarget?.logoUrl ?? store?.logoUrl}
        minDurationMs={560}
      />
      <aside className={`hidden md:flex shrink-0 flex-col rounded-bento border border-border/70 bg-card/95 backdrop-blur-xl shadow-card sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto transition-[width] duration-200 ${sidebarCollapsed ? "w-20" : "w-64"}`}>
        <AdminSidebarContent
          store={store}
          stores={stores}
          user={user}
          navItems={navItems}
          collapsed={sidebarCollapsed}
          showStoreSwitcher={showStoreSwitcher}
          onSelectStore={(id) => void handleSelectStore(id)}
          onLogout={logout}
        />
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[min(100%,18rem)] p-0 flex flex-col gap-0 border-border/70">
          <AdminSidebarContent
            store={store}
            stores={stores}
            user={user}
            navItems={navItems}
            collapsed={false}
            showStoreSwitcher={showStoreSwitcher}
            onSelectStore={(id) => {
              void handleSelectStore(id);
              setMobileNavOpen(false);
            }}
            onNavigate={() => setMobileNavOpen(false)}
            onLogout={logout}
          />
        </SheetContent>
      </Sheet>

      {/* Conteúdo */}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        <header className="sticky top-4 md:top-6 z-30 shrink-0">
          <div className="flex min-h-[3.25rem] items-center gap-3 rounded-full border border-border/70 bg-card/90 px-4 py-2 shadow-card backdrop-blur-xl md:px-6">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden h-9 w-9 shrink-0 rounded-full"
              onClick={() => setMobileNavOpen(true)}
              title="Abrir menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex h-9 w-9 rounded-full"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              title={sidebarCollapsed ? "Expandir menu" : "Minimizar menu"}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </Button>
            <h1 className="text-base font-semibold tracking-tight truncate">{current?.label ?? "Painel"}</h1>
            <div className="hidden sm:flex items-center gap-2 ml-auto max-w-sm w-full">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={globalSearch}
                  onFocus={() => {
                    setCommandOpen(true);
                    setCommandQuery(globalSearch);
                    void loadSearchData();
                  }}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      setCommandOpen(true);
                      setCommandQuery(globalSearch);
                      void loadSearchData();
                    }
                  }}
                  placeholder="Ctrl+K para busca global"
                  className="pl-9 h-10 rounded-full border-border/80 bg-background/80 pr-14"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full border border-border/70 px-2 py-0.5 text-[10px] text-muted-foreground inline-flex items-center gap-1 bg-card/90">
                  <Command className="h-3 w-3" />K
                </span>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="ml-auto sm:ml-0 h-10 w-10 shrink-0 rounded-full relative">
              <Bell className="h-4 w-4" />
              <span className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-destructive ring-2 ring-card" />
            </Button>
          </div>
        </header>
        <main className="flex-1 min-h-0 animate-in-fade md:px-1">
          <Outlet />
        </main>
      </div>
      <CommandDialog
        open={commandOpen}
        onOpenChange={(open) => {
          setCommandOpen(open);
          if (!open) {
            setGlobalSearch("");
            setCommandQuery("");
          }
        }}
      >
        <CommandInput
          value={commandQuery}
          onValueChange={(value) => {
            setCommandQuery(value);
            setGlobalSearch(value);
          }}
          placeholder="Busque por pedido, cliente, produto ou acao..."
        />
        <CommandList>
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
          <CommandGroup heading="Atalhos">
            <CommandItem onSelect={() => closeAndGo("/admin")}>
              Dashboard
              <CommandShortcut>Ir</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => closeAndGo("/admin/pedidos")}>
              Pedidos
              <CommandShortcut>Ir</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => closeAndGo("/admin/produtos")}>
              Produtos
              <CommandShortcut>Ir</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => closeAndGo("/admin/clientes")}>
              Clientes
              <CommandShortcut>Ir</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Pedidos">
            {filteredOrders.map((order) => (
              <CommandItem key={order.id} onSelect={() => closeAndGo(`/admin/pdv?editOrder=${order.id}`)}>
                Pedido {order.code} - {order.customerName}
                <CommandShortcut>PDV</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Produtos">
            {filteredProducts.map((product) => (
              <CommandItem
                key={product.id}
                onSelect={() => closeAndGo(`/admin/produtos?q=${encodeURIComponent(product.name)}`)}
              >
                {product.name}
                <CommandShortcut>Filtrar</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Clientes">
            {filteredCustomers.map((customer) => (
              <CommandItem
                key={customer.id}
                onSelect={() => closeAndGo(`/admin/clientes?q=${encodeURIComponent(customer.name)}`)}
              >
                {customer.name}
                <CommandShortcut>Filtrar</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <div className="fixed bottom-4 right-4 z-50">
        {supportMinimized ? (
          <Button
            type="button"
            className="rounded-full h-12 px-4 shadow-lg gap-2"
            onClick={() => setSupportMinimized(false)}
          >
            <MessageCircle className="h-4 w-4" />
            Suporte
          </Button>
        ) : (
          <div className="w-[320px] rounded-bento border border-border/70 bg-card/95 backdrop-blur-xl shadow-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Falar com suporte</p>
                <p className="text-xs text-muted-foreground">Envio rápido via WhatsApp</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={supportSending}
                onClick={() => setSupportMinimized(true)}
              >
                <Minimize2 className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Descreva rapidamente seu problema..."
              className="min-h-24 resize-none"
              maxLength={300}
              disabled={supportSending}
            />
            <Button
              type="button"
              className="w-full gap-2"
              disabled={!supportWhatsapp?.trim() || !store?.id || supportSending}
              onClick={handleContactSupport}
            >
              {supportSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Enviar para suporte
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      <Dialog open={showForcePasswordModal} onOpenChange={() => { }}>
        <DialogContent className="sm:max-w-md [&>button]:hidden">
          <DialogHeader>
            <DialogTitle>Atualizacao obrigatoria de senha</DialogTitle>
            <DialogDescription>
              Identificamos que voce ainda esta usando a senha padrao gerada pela plataforma. Para continuar, atualize sua senha agora.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="forced-reset-access-code">Codigo de acesso</Label>
              <Input
                id="forced-reset-access-code"
                value={resetAccessCode}
                onChange={(event) => setResetAccessCode(event.target.value)}
                placeholder="FG8TTV"
              />
            </div>

            {recoverySent && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="forced-reset-recovery-code">Codigo de recuperacao</Label>
                  <Input
                    id="forced-reset-recovery-code"
                    value={recoveryCode}
                    onChange={(event) => setRecoveryCode(event.target.value)}
                    placeholder="123456"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="forced-reset-new-password">Nova senha</Label>
                  <Input
                    id="forced-reset-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="NovaSenha@123"
                  />
                </div>
              </>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Apos confirmar a nova senha, a plataforma vai deslogar voce para que faca login novamente.
          </p>

          <DialogFooter>
            {!recoverySent ? (
              <Button type="button" onClick={() => void handleRequestResetCode()} disabled={isRequestingResetCode}>
                {isRequestingResetCode ? "Enviando..." : "Enviar codigo por email"}
              </Button>
            ) : (
              <Button type="button" onClick={() => void handleConfirmForcedPasswordReset()} disabled={isConfirmingPasswordReset}>
                {isConfirmingPasswordReset ? "Atualizando..." : "Atualizar senha e sair"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
