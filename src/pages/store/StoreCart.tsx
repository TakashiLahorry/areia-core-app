import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft } from "lucide-react";
import { useTenant } from "@/contexts/TenantTheme";
import { useCart } from "@/contexts/Cart";
import { CATALOG_PRICE_ON_REQUEST, formatBRL, formatCatalogLineTotal, formatCatalogUnitPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";

export default function StoreCart() {
  const tenant = useTenant();
  const { items, setQty, remove, total } = useCart();
  const cartHidesAnyPrice = items.some((it) => it.showPriceInCatalog === false);

  if (items.length === 0) {
    return (
      <div className="container py-20 text-center max-w-md mx-auto">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-secondary mx-auto">
          <ShoppingBag className="h-7 w-7 text-muted-foreground" />
        </div>
        <h1 className="mt-5 font-sans text-3xl sm:text-4xl font-bold tracking-tight">Seu carrinho está vazio</h1>
        <p className="mt-2 text-muted-foreground">Que tal explorar o catálogo da {tenant.name}?</p>
        <Link to={`/loja/${tenant.slug}`} className="inline-block mt-6">
          <Button>Voltar à loja</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-5xl">
      <Link to={`/loja/${tenant.slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5">
        <ArrowLeft className="h-3.5 w-3.5" /> Continuar comprando
      </Link>

      <h1 className="font-sans text-3xl sm:text-4xl font-bold tracking-tight mb-5">Seu carrinho</h1>

      <div className="grid lg:grid-cols-[1fr,360px] gap-6">
        <ul className="rounded-bento border border-border/60 bg-card divide-y divide-border overflow-hidden shadow-card">
          {items.map((it) => (
            <li key={`${it.productId}-${it.variantId ?? ""}`} className="p-4 flex gap-4">
              <div className="h-20 w-20 rounded-md bg-muted overflow-hidden shrink-0">
                {it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm">{it.name}</div>
                {it.variantName && <div className="text-xs text-muted-foreground">{it.variantName}</div>}
                <div className="mt-1 text-sm text-muted-foreground">{formatCatalogUnitPrice(it.unitPrice, it.showPriceInCatalog)}</div>
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-md border border-border">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(it.productId, it.quantity - 1, it.variantId)}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-7 text-center text-xs tabular-nums">{it.quantity}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(it.productId, it.quantity + 1, it.variantId)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => remove(it.productId, it.variantId)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="text-sm font-semibold shrink-0">{formatCatalogLineTotal(it.unitPrice, it.quantity, it.showPriceInCatalog)}</div>
            </li>
          ))}
        </ul>

        <aside className="rounded-bento border border-border/60 bg-card p-5 h-fit lg:sticky lg:top-20 space-y-4 shadow-card">
          <h3 className="font-semibold">Resumo</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className={cartHidesAnyPrice ? "" : "tabular-nums"}>{cartHidesAnyPrice ? CATALOG_PRICE_ON_REQUEST : formatBRL(total)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Entrega</span><span className="text-muted-foreground">Calculado no checkout</span></div>
          </div>
          <div className="pt-3 border-t border-border flex justify-between font-semibold">
            <span>Total</span><span className={cartHidesAnyPrice ? "" : "tabular-nums"}>{cartHidesAnyPrice ? CATALOG_PRICE_ON_REQUEST : formatBRL(total)}</span>
          </div>
          <Link to={`/loja/${tenant.slug}/checkout`} className="block">
            <Button className="w-full h-11">Ir para o checkout</Button>
          </Link>
        </aside>
      </div>
    </div>
  );
}
