import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { ChevronLeft, Minus, Plus, ShoppingBag, Truck, Shield, RotateCcw } from "lucide-react";
import { useTenant } from "@/contexts/TenantTheme";
import { useCart } from "@/contexts/Cart";
import { getProductById } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function StoreProduct() {
  const tenant = useTenant();
  const { add } = useCart();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const product = id ? getProductById(id) : undefined;
  const [variant, setVariant] = useState(product?.variants?.[0]);
  const [qty, setQty] = useState(1);

  if (!product || product.tenantId !== tenant.id) {
    return (
      <div className="container py-20 text-center">
        <p className="text-muted-foreground">Produto não encontrado.</p>
      </div>
    );
  }

  const addToCart = (goToCart = false) => {
    add({
      productId: product.id,
      variantId: variant?.id,
      name: product.name,
      variantName: variant?.name,
      unitPrice: product.price + (variant?.priceDelta ?? 0),
      quantity: qty,
      image: product.images[0],
    });
    toast.success("Adicionado ao carrinho");
    if (goToCart) navigate(`/loja/${tenant.slug}/carrinho`);
  };

  return (
    <div className="container py-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5">
        <ChevronLeft className="h-3.5 w-3.5" /> Voltar
      </button>

      <div className="grid lg:grid-cols-2 gap-8 lg:gap-14">
        <div className="rounded-2xl overflow-hidden border border-border bg-muted aspect-square">
          <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
        </div>

        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{product.name}</h1>
          <div className="mt-2 text-3xl font-semibold tabular-nums">{formatBRL(product.price)}</div>
          <p className="mt-5 text-muted-foreground leading-relaxed">{product.description}</p>

          {product.variants && (
            <div className="mt-7">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Tamanho</div>
              <div className="flex gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVariant(v)}
                    className={`min-w-12 px-4 h-10 rounded-md border text-sm transition-all ${variant?.id === v.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-foreground/40"}`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-md border border-border">
              <Button variant="ghost" size="icon" className="h-10 w-10" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-8 text-center text-sm font-medium tabular-nums">{qty}</span>
              <Button variant="ghost" size="icon" className="h-10 w-10" onClick={() => setQty((q) => q + 1)}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Button size="lg" className="flex-1 gap-2" onClick={() => addToCart(false)}>
              <ShoppingBag className="h-4 w-4" /> Adicionar
            </Button>
            <Button size="lg" variant="outline" className="hidden sm:inline-flex" onClick={() => addToCart(true)}>
              Comprar agora
            </Button>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 pt-6 border-t border-border">
            {[
              { icon: Truck, t: "Envio rápido" },
              { icon: Shield, t: "Compra segura" },
              { icon: RotateCcw, t: "Troca fácil" },
            ].map((b) => (
              <div key={b.t} className="text-xs text-muted-foreground flex items-center gap-2">
                <b.icon className="h-4 w-4" /> {b.t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
