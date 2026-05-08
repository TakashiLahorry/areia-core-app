import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, ScanLine, Settings, ExternalLink, Bell, Search, LogOut, Tags, Users, Command, MessageCircle, Minimize2, Send, Loader2,
  Landmark,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { evolutionMessageService } from "@/service/evolution";
import { digitsOnly } from "@/lib/brazil-contact";

const nav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/categorias", label: "Categorias", icon: Tags },
  { to: "/admin/produtos", label: "Produtos", icon: Package },
  { to: "/admin/clientes", label: "Clientes", icon: Users },
  { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
  { to: "/admin/pdv", label: "PDV", icon: ScanLine },
  { to: "/admin/financeiro", label: "Financeiro", icon: Landmark },
];

export default function AdminLayout() {
  const supportInstanceId = import.meta.env.VITE_SUPPORT_EVOLUTION_INSTANCE_ID;
  const supportWhatsapp = import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER;
  const { user, isLoading: authIsLoading, logout } = useAuth();
  const { isLoading: licenseLoading, isValid: isLicenseValid } = useLicense();
  const {
    store,
    isLoading: storeLoading,
    error: storeError,
    loadStoresByTenant,
    setStore,
  } = useStore();
  const navigate = useNavigate();
  const loc = useLocation();
  const current = nav.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));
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

  const handleContactSupport = async () => {
    const trimmedMessage = supportMessage.trim();
    if (!trimmedMessage) {
      toast.error("Digite uma mensagem curta para o suporte.");
      return;
    }
    if (!supportWhatsapp?.trim()) {
      toast.error("Número de suporte não configurado.");
      return;
    }
    if (!supportInstanceId?.trim()) {
      toast.error("Instância Evolution de suporte não configurada.");
      return;
    }

    const message = [
      "Olá, suporte Areia! Preciso de ajuda.",
      "",
      "📌 *Dados do cliente*",
      `- Loja: ${store?.name ?? "Não identificada"}`,
      `- Usuário: ${user?.name ?? "Não informado"}`,
      `- E-mail: ${user?.email ?? "Não informado"}`,
      "",
      "🛠️ *Resumo do problema*",
      trimmedMessage,
    ].join("\n");

    const targetNumber = digitsOnly(supportWhatsapp);
    if (!targetNumber) {
      toast.error("Número de suporte inválido.");
      return;
    }
    try {
      setSupportSending(true);
      await evolutionMessageService.sendText(supportInstanceId, {
        number: targetNumber,
        text: message,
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

  if (authIsLoading || storeLoading || !store) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span>{storeError ? `Erro: ${storeError}` : authIsLoading ? "Restaurando sessão..." : "Carregando loja..."}</span>
      </div>
    );
  }

  if (!store.tenant?.active) {
    return <TenantBlockedGate storeName={store.name} />;
  }

  if (licenseLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span>Validando licença da loja...</span>
      </div>
    );
  }

  if (!isLicenseValid) {
    return <LicenseActivationGate />;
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
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  logout();
                }}
                className="gap-2"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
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
                className="pl-8 h-9 bg-background pr-14"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground inline-flex items-center gap-1">
                <Command className="h-3 w-3" />K
              </span>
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
          <div className="w-[320px] rounded-xl border border-border bg-card shadow-xl p-4 space-y-3">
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
              disabled={!supportWhatsapp?.trim() || !supportInstanceId?.trim() || supportSending}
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
    </div>
  );
}
