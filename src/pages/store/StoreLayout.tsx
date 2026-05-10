import { Link, Outlet, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ShoppingBag,
  Search,
  Loader2,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Truck,
  Coins,
  PackageSearch,
} from "lucide-react";
import { TenantThemeProvider, useTenant } from "@/contexts/TenantTheme";
import { CartProvider, useCart } from "@/contexts/Cart";
import { usePublicStore } from "@/contexts/PublicStoreContext";
import { Input } from "@/components/ui/input";
import { applyThemeVariables, resolveThemeForStore } from "@/lib/tenantTheme";
import { isLogoImageUrl, storeToStorefrontTenant } from "@/lib/storefrontTenant";
import {
  formatStoreAddressLine,
  instagramHref,
  mailtoHref,
  telHref,
  whatsappHref,
} from "@/lib/storefrontInfo";
import { formatBRL } from "@/lib/format";
import { StorefrontProductPrice } from "@/components/storefront/StorefrontProductPrice";
import StoreNotFound from "./StoreNotFound";
import { TenantBlockedGate } from "@/components/access/TenantBlockedGate";

function StoreLogoMark({ logo, name }: { logo: string; name: string }) {
  if (isLogoImageUrl(logo)) {
    return (
      <img
        src={logo}
        alt={name}
        className="h-full w-full object-cover"
      />
    );
  }
  return <span className="select-none">{logo}</span>;
}

function StoreHeader() {
  const tenant = useTenant();
  const { count } = useCart();
  const { store } = usePublicStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const query = searchParams.get("q") ?? "";
  const suggestions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const source = (store?.products ?? []).filter((p) => p.active);
    if (!normalized) return source.slice(0, 8);
    return source
      .filter((p) => p.name.toLowerCase().includes(normalized))
      .slice(0, 8);
  }, [store?.products, query]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!searchWrapperRef.current) return;
      if (!searchWrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleQueryChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    const normalized = value.trim();
    if (normalized) {
      next.set("q", value);
    } else {
      next.delete("q");
    }
    setSearchParams(next, { replace: true });
  };

  const productImageUrl = (product: { images?: string[]; imageUrl?: string }) =>
    (product.images && product.images[0]) || product.imageUrl || "";

  return (
    <header className="sticky top-4 z-30">
      <div className="container">
        <div className="h-16 flex items-center gap-4 rounded-full border border-border/70 bg-card/90 px-4 shadow-card backdrop-blur-xl">
        <Link to={`/loja/${tenant.slug}`} className="flex items-center gap-2.5 min-w-0">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground text-base font-semibold shrink-0 overflow-hidden">
            <StoreLogoMark logo={tenant.logo} name={tenant.name} />
          </div>
          <span className="font-semibold tracking-tight truncate">{tenant.name}</span>
        </Link>
        <div ref={searchWrapperRef} className="hidden md:flex relative flex-1 max-w-md mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Buscar produtos..."
            className="pl-9 h-10 rounded-full bg-background/80 border-border/70 focus-visible:bg-background"
          />
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-40 top-[calc(100%+8px)] left-0 right-0 rounded-bento border border-border/70 bg-popover shadow-card overflow-hidden max-h-80 overflow-y-auto">
              {suggestions.map((product) => {
                const image = productImageUrl(product);
                return (
                  <Link
                    key={product.id}
                    to={`/loja/${tenant.slug}/produto/${product.id}`}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/40 border-b border-border last:border-0"
                    onClick={() => setShowSuggestions(false)}
                  >
                    <div className="h-10 w-10 rounded-md bg-muted overflow-hidden shrink-0">
                      {image ? (
                        <img
                          src={image}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium line-clamp-1">{product.name}</div>
                      <StorefrontProductPrice
                        product={product}
                        baseUnitPrice={Number(product.price ?? 0)}
                        className="text-xs"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <Link
            to={`/loja/${tenant.slug}/consultar-pedido`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 sm:px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
            title="Consultar status do pedido"
          >
            <PackageSearch className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Meu pedido</span>
          </Link>
          <Link to={`/loja/${tenant.slug}/carrinho`} className="relative inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-sm hover:bg-secondary/60 transition-colors">
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Carrinho</span>
            {count > 0 && (
              <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold tabular-nums">
                {count}
              </span>
            )}
          </Link>
        </div>
        </div>
      </div>
    </header>
  );
}

function contactIconLink(
  href: string | null,
  label: string,
  icon: ReactNode,
) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-muted/80 transition-colors"
    >
      {icon}
    </a>
  );
}

/** Botão flutuante apenas quando a loja informou WhatsApp (link wa.me direto ao número da loja). */
function StoreFloatingWhatsapp() {
  const { store } = usePublicStore();
  if (!store?.whatsAppNumber?.trim()) return null;
  const href = whatsappHref(store.whatsAppNumber);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg ring ring-black/5 hover:brightness-110 transition-[filter,transform] hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label="WhatsApp da loja"
      title="WhatsApp"
    >
      <MessageCircle className="h-7 w-7" strokeWidth={2} />
    </a>
  );
}

function StoreFooter() {
  const tenant = useTenant();
  const { store } = usePublicStore();
  if (!store) return null;

  const addressLine = formatStoreAddressLine(store);
  const wa = whatsappHref(store.whatsAppNumber);
  const ig = instagramHref(store.instagramLink);
  const mail = mailtoHref(store.email);
  const tel = telHref(store.cellphone);
  const hasContact = !!(wa || ig || mail || tel);

  return (
    <footer className="mt-16">
      <div className="container rounded-bento border border-border/60 bg-card py-12 px-5 md:px-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 shadow-card">
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground text-lg font-semibold overflow-hidden shrink-0 border border-border">
              <StoreLogoMark logo={tenant.logo} name={tenant.name} />
            </div>
            <div>
              <div className="font-semibold text-foreground leading-tight">{tenant.name}</div>
              <p className="text-xs text-muted-foreground mt-0.5">{tenant.hours}</p>
            </div>
          </div>
          {store.description?.trim() ? (
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">{store.description.trim()}</p>
          ) : null}
        </div>

        <div className="lg:col-span-3 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Pedidos & entrega
          </div>
          <ul className="text-sm text-muted-foreground space-y-2.5">
            <li className="flex gap-2.5">
              <Truck className="h-4 w-4 shrink-0 mt-0.5 text-foreground/70" aria-hidden />
              <span>
                <span className="text-foreground font-medium">Taxa de entrega: </span>
                {store.deliveryFee > 0 ? formatBRL(store.deliveryFee) : "Grátis ou a combinar"}
              </span>
            </li>
            <li className="flex gap-2.5">
              <Coins className="h-4 w-4 shrink-0 mt-0.5 text-foreground/70" aria-hidden />
              <span>
                <span className="text-foreground font-medium">Pedido mínimo: </span>
                {store.minimumOrderAmount > 0 ? formatBRL(store.minimumOrderAmount) : "Sem valor mínimo"}
              </span>
            </li>
            <li>
              <Link
                to={`/loja/${tenant.slug}/consultar-pedido`}
                className="text-sm text-primary font-medium hover:underline underline-offset-4 inline-flex items-center gap-1.5"
              >
                <PackageSearch className="h-3.5 w-3.5" />
                Acompanhar um pedido
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Contato
          </div>
          {hasContact ? (
            <div className="flex flex-wrap gap-2">
              {contactIconLink(wa, "WhatsApp", <MessageCircle className="h-4 w-4" />)}
              {contactIconLink(ig, "Instagram", <Instagram className="h-4 w-4" />)}
              {contactIconLink(mail, "E-mail", <Mail className="h-4 w-4" />)}
              {contactIconLink(tel, "Telefone", <Phone className="h-4 w-4" />)}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Dados de contato não informados.</p>
          )}
        </div>

        <div className="lg:col-span-2 space-y-3 sm:col-span-2 lg:col-span-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Endereço
          </div>
          {addressLine ? (
            <p className="text-sm text-muted-foreground flex gap-2 leading-relaxed">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-foreground/70" aria-hidden />
              <span>{addressLine}</span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Endereço não informado.</p>
          )}
        </div>
      </div>

      <div className="container border-x border-b border-border/60 rounded-b-[var(--radius-bento)]">
        <div className="border-t border-border/80">
        <div className="container py-4 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} {tenant.name}</span>
          <Link to="/" className="hover:text-foreground transition-colors sm:ml-auto">
            Plataforma Catálogo
          </Link>
        </div>
        </div>
      </div>
    </footer>
  );
}

export default function StoreLayout() {
  const { store, isLoading, error } = usePublicStore();

  useEffect(() => {
    if (!store) return;
    applyThemeVariables(resolveThemeForStore(store));
  }, [store]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span>Carregando loja…</span>
      </div>
    );
  }

  if (error || !store) {
    return <StoreNotFound />;
  }

  if (store.tenant?.active === false) {
    return <TenantBlockedGate storeName={store.name} />;
  }

  const tenant = storeToStorefrontTenant(store);

  return (
    <TenantThemeProvider tenant={tenant}>
      <CartProvider tenantId={store.id}>
        <StoreHeader />
        <main className="animate-in-fade pt-2">
          <Outlet />
        </main>
        <StoreFloatingWhatsapp />
        <StoreFooter />
      </CartProvider>
    </TenantThemeProvider>
  );
}
