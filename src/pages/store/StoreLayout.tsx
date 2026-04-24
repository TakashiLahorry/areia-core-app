import { Link, Outlet, useParams } from "react-router-dom";
import { ShoppingBag, Search } from "lucide-react";
import { getTenantBySlug } from "@/data/mock";
import { TenantThemeProvider, useTenant } from "@/contexts/TenantTheme";
import { CartProvider, useCart } from "@/contexts/Cart";
import { Input } from "@/components/ui/input";
import StoreNotFound from "./StoreNotFound";

function StoreHeader() {
  const tenant = useTenant();
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-30 bg-background/85 backdrop-blur border-b border-border">
      <div className="container h-16 flex items-center gap-4">
        <Link to={`/loja/${tenant.slug}`} className="flex items-center gap-2.5 min-w-0">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground text-base font-semibold shrink-0">
            {tenant.logo}
          </div>
          <span className="font-display font-bold tracking-tight truncate">{tenant.name}</span>
        </Link>
        <div className="hidden md:flex relative flex-1 max-w-md mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input placeholder="Buscar produtos…" className="pl-9 h-9 bg-secondary/50 border-transparent focus-visible:bg-background" />
        </div>
        <Link to={`/loja/${tenant.slug}/carrinho`} className="ml-auto relative inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm hover:bg-secondary/60 transition-colors">
          <ShoppingBag className="h-4 w-4" />
          <span className="hidden sm:inline">Carrinho</span>
          {count > 0 && (
            <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold tabular-nums">
              {count}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}

function StoreFooter() {
  const tenant = useTenant();
  return (
    <footer className="border-t border-border mt-16">
      <div className="container py-10 text-sm text-muted-foreground flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded bg-primary text-primary-foreground text-xs font-semibold">
            {tenant.logo}
          </div>
          <span>{tenant.name} · {tenant.hours}</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/" className="hover:text-foreground transition-colors">Plataforma Catalogo</Link>
        </div>
      </div>
    </footer>
  );
}

export default function StoreLayout() {
  const { slug } = useParams<{ slug: string }>();
  const tenant = slug ? getTenantBySlug(slug) : undefined;

  if (!tenant) return <StoreNotFound />;

  return (
    <TenantThemeProvider tenant={tenant}>
      <CartProvider tenantId={tenant.id}>
        <StoreHeader />
        <main className="animate-in-fade">
          <Outlet />
        </main>
        <StoreFooter />
      </CartProvider>
    </TenantThemeProvider>
  );
}
