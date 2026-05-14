import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Coins, Loader2, Sparkles, Truck } from "lucide-react";
import { useTenant } from "@/contexts/TenantTheme";
import { usePublicStore } from "@/contexts/PublicStoreContext";
import { useStorefrontCatalog } from "@/hooks/use-storefront-catalog";
import { formatBRL } from "@/lib/format";
import { isLogoImageUrl } from "@/lib/storefrontTenant";
import { Badge } from "@/components/ui/badge";
import { StorefrontProductPrice } from "@/components/storefront/StorefrontProductPrice";
import { ProductShareButton } from "@/components/storefront/ProductShareButton";

function productImageUrl(p: { images?: string[]; imageUrl?: string }) {
  return (p.images && p.images[0]) || p.imageUrl || "";
}

export default function StoreHome() {
  const tenant = useTenant();
  const { store } = usePublicStore();
  const [searchParams] = useSearchParams();
  const { products: allProducts, categories, isLoading } = useStorefrontCatalog();
  const products = allProducts.filter((p) => p.active);
  const [cat, setCat] = useState<string>("all");
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const backdropImage = (store.coverImageUrl && store.coverImageUrl.trim()) || tenant.banner;

  const byCategory = cat === "all" ? products : products.filter((p) => p.category?.id === cat);
  const list = !query
    ? byCategory
    : byCategory.filter((p) => {
      const categoryName = p.category?.name ?? "";
      const haystack = `${p.name} ${categoryName}`.toLowerCase();
      return haystack.includes(query);
    });
  const spotlight = products.slice(0, 3);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground gap-3">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span>Carregando catálogo…</span>
      </div>
    );
  }

  return (
    <div className="relative isolate">
      <div className="absolute inset-x-0 top-0 h-[420px] pointer-events-none overflow-hidden -z-10">
        {backdropImage ? (
          <img
            src={backdropImage}
            alt={tenant.name}
            className="h-full w-full object-cover opacity-25 scale-105"
          />
        ) : (
          <div className="h-full w-full bg-muted/40" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/50 to-background" />
      </div>

      <section className="container relative pt-8 sm:pt-10">
        <div className="rounded-[28px] border border-border/70 bg-card/80 backdrop-blur overflow-hidden">
          <div className="grid lg:grid-cols-[1.15fr,0.85fr]">
            <div className="p-5 sm:p-8 lg:p-9">
              <div className="flex items-start gap-4 sm:gap-5">
                <div className="grid h-14 w-14 sm:h-16 sm:w-16 place-items-center rounded-2xl bg-primary text-primary-foreground text-2xl shadow-card shrink-0 overflow-hidden border border-primary/40">
                  {isLogoImageUrl(tenant.logo) ? (
                    <img src={tenant.logo} alt={tenant.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="select-none">{tenant.logo}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <h1 className="font-sans text-4xl sm:text-5xl font-bold leading-[1.05] tracking-tight text-balance">
                      {tenant.name}
                    </h1>
                    <Badge
                      variant="outline"
                      className={tenant.status === "open" ? "border-success/40 bg-success/10 text-success" : "border-muted-foreground/30 text-muted-foreground"}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full mr-1.5 ${tenant.status === "open" ? "bg-success" : "bg-muted-foreground"}`} />
                      {tenant.status === "open" ? "Aberto" : "Fechado"}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-2xl">
                    {tenant.description}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">{tenant.hours}</p>
                </div>
              </div>

              <div className="mt-6 grid sm:grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-border/70 bg-background/80 px-3.5 py-3 shadow-card">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Produtos</div>
                  <div className="text-sm font-semibold mt-0.5">{products.length} ativos</div>
                </div>
                <div className="rounded-2xl border border-border/70 bg-background/80 px-3.5 py-3 shadow-card">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Entrega</div>
                  <div className="text-sm font-semibold mt-0.5">
                    {store.config?.offersDelivery
                      ? store.deliveryFee > 0
                        ? formatBRL(store.deliveryFee)
                        : "Grátis"
                      : "Retirada na loja"}
                  </div>
                </div>
                <div className="rounded-2xl border border-border/70 bg-background/80 px-3.5 py-3 shadow-card">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Pedido mínimo</div>
                  <div className="text-sm font-semibold mt-0.5">
                    {store.minimumOrderAmount > 0 ? formatBRL(store.minimumOrderAmount) : "Sem mínimo"}
                  </div>
                </div>
              </div>
            </div>

            <div className="relative min-h-[240px] lg:min-h-full border-t lg:border-t-0 lg:border-l border-border/70 bg-muted/30">
              <img src={tenant.banner} alt={tenant.name} className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-tr from-black/55 via-black/25 to-transparent" />
              <div className="relative h-full p-5 sm:p-7 flex flex-col justify-end">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 text-white text-xs px-3 py-1 w-fit backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5" />
                  Catálogo em destaque
                </div>
                <p className="mt-3 text-white/90 text-sm max-w-xs">
                  Explore itens selecionados e finalize seu pedido em poucos passos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {spotlight.length > 0 && (
        <section className="container mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-tight">Seleção da loja</h2>
            <span className="text-xs text-muted-foreground">Destaques</span>
          </div>
          <div className="grid md:grid-cols-3 gap-3.5">
            {spotlight.map((p) => {
              const img = productImageUrl(p);
              return (
                <Link
                  key={`spotlight-${p.id}`}
                  to={`/loja/${tenant.slug}/produto/${p.id}`}
                  className="group rounded-2xl border border-border bg-card/85 overflow-hidden p-3 flex items-center gap-3 transition-colors hover:bg-card"
                >
                  <div className="h-16 w-16 rounded-xl overflow-hidden bg-muted shrink-0">
                    {img ? <img src={img} alt={p.name} className="h-full w-full object-cover" loading="lazy" /> : null}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                    <StorefrontProductPrice product={p} baseUnitPrice={p.price} />
                  </div>
                  <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="container mt-6 pb-8">
        <div className="grid lg:grid-cols-[280px,1fr] gap-5 lg:gap-6">
          <aside className="lg:sticky lg:top-24 h-fit rounded-bento border border-border/60 bg-card p-4 shadow-card">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Navegação</div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setCat("all")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-full text-sm border transition-colors ${cat === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-muted/40"}`}
              >
                Todos os produtos
                <span className={`ml-1.5 text-xs ${cat === "all" ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                  ({products.length})
                </span>
              </button>
              {categories.map((c) => {
                const n = products.filter((p) => p.category?.id === c.id).length;
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setCat(c.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-full text-sm border transition-colors ${cat === c.id ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-muted/40"}`}
                  >
                    <span className="inline-flex items-center gap-2 flex-wrap">
                      <span>{c.name}</span>
                      {c.isPromo && Number(c.promoDiscount) > 0 ? (
                        <span
                          className={`text-[10px] font-semibold rounded-full px-2 py-0.5 ${
                            cat === c.id
                              ? "bg-primary-foreground/15 text-primary-foreground"
                              : "bg-destructive/12 text-destructive"
                          }`}
                        >
                          -{Math.round(Number(c.promoDiscount))}%
                        </span>
                      ) : null}
                    </span>
                    <span className={`ml-1.5 text-xs ${cat === c.id ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                      ({n})
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-muted-foreground space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" />
                {store.config?.offersDelivery
                  ? `Entrega: ${store.deliveryFee > 0 ? formatBRL(store.deliveryFee) : "grátis"}`
                  : "Retirada na loja (entrega não disponível no catálogo)"}
              </div>
              <div className="flex items-center gap-1.5">
                <Coins className="h-3.5 w-3.5" />
                Mínimo: {store.minimumOrderAmount > 0 ? formatBRL(store.minimumOrderAmount) : "sem mínimo"}
              </div>
            </div>
          </aside>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold tracking-tight">
                {cat === "all" ? "Todos os produtos" : "Categoria selecionada"}
              </h2>
              <span className="text-xs text-muted-foreground">
                {list.length} item(ns){query ? " · busca aplicada" : ""}
              </span>
            </div>

            <div className="grid gap-4 sm:gap-5 grid-cols-2 xl:grid-cols-3">
              {list.map((p) => {
                const img = productImageUrl(p);
                const productPath = `/loja/${tenant.slug}/produto/${p.id}`;
                return (
                  <div
                    key={p.id}
                    className="group rounded-bento border border-border/60 bg-card overflow-hidden shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_20px_60px_-35px_hsl(var(--primary)/0.7)]"
                  >
                    <Link to={productPath} className="block">
                      <div className="aspect-[5/4] bg-muted overflow-hidden relative">
                        {img ? (
                          <img src={img} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        {p.stock < 5 && p.stock > 0 && (
                          <Badge className="absolute top-2 left-2 bg-warning/95 text-warning-foreground hover:bg-warning text-[10px]">
                            Últimas {p.stock}
                          </Badge>
                        )}
                      </div>
                      <div className="p-3.5">
                        <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                        <div className="mt-2 flex items-end justify-between gap-2">
                          <StorefrontProductPrice product={p} baseUnitPrice={p.price} large />
                          <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-muted-foreground group-hover:text-primary transition-colors">
                            Ver produto <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                    <div className="px-3 pb-3 flex justify-end border-t border-border/60 bg-card/80">
                      <ProductShareButton
                        productUrl={productPath}
                        productName={p.name}
                        size="sm"
                        variant="ghost"
                        className="h-8 -mr-1 text-muted-foreground hover:text-foreground"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {list.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border p-10 mt-2 text-center text-sm text-muted-foreground">
                Nenhum produto encontrado para esta categoria.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
