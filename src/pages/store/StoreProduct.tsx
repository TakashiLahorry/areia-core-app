import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { ChevronLeft, Loader2, Minus, Plus, ShoppingBag, Truck, Shield, RotateCcw } from "lucide-react";
import { useTenant } from "@/contexts/TenantTheme";
import { useCart } from "@/contexts/Cart";
import { useStorefrontProduct } from "@/hooks/use-storefront-product";
import type { ProductVariant } from "@/types/product-variant";
import { applyCategoryPromoToUnitPrice } from "@/lib/category-promo-price";
import { Button } from "@/components/ui/button";
import { StorefrontProductPrice } from "@/components/storefront/StorefrontProductPrice";
import { ProductShareButton } from "@/components/storefront/ProductShareButton";
import { toast } from "sonner";

function productImageUrl(p: { images?: string[]; imageUrl?: string }) {
  return (p.images && p.images[0]) || p.imageUrl || "";
}

export default function StoreProduct() {
  const tenant = useTenant();
  const { add } = useCart();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { product, isLoading } = useStorefrontProduct(id);
  const [variant, setVariant] = useState<ProductVariant | undefined>(undefined);
  const [qty, setQty] = useState(1);

  const productPageUrl = useMemo(
    () => (id && tenant.slug ? `/loja/${tenant.slug}/produto/${id}` : ""),
    [id, tenant.slug],
  );

  const pageTitle = useMemo(() => {
    if (!product) return tenant.name;
    return `${product.name} · ${tenant.name}`;
  }, [product, tenant.name]);

  const metaDescription = useMemo(() => {
    if (!product) return "";
    const raw = (product.description || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const base = raw.length ? raw : `${product.name} — ${tenant.name}`;
    return base.length > 220 ? `${base.slice(0, 218)}…` : base;
  }, [product, tenant.name]);

  const canonicalUrl = useMemo(() => {
    if (!product || !productPageUrl) return "";
    if (typeof window === "undefined") return productPageUrl;
    return `${window.location.origin}${productPageUrl}`;
  }, [product, productPageUrl]);

  useEffect(() => {
    if (!product) {
      setVariant(undefined);
      return;
    }
    setVariant(product.variants?.[0]);
    setQty(1);
  }, [product]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground gap-3">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span>Carregando produto…</span>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-20 text-center">
        <p className="text-muted-foreground">Produto não encontrado.</p>
        <Link to={`/loja/${tenant.slug}`} className="inline-block mt-4 text-primary underline-offset-4 hover:underline">
          Voltar à loja
        </Link>
      </div>
    );
  }

  const baseUnitPrice = variant ? variant.price : product.price;
  const unitPrice = applyCategoryPromoToUnitPrice(baseUnitPrice, product);
  const mainImage = variant?.imageUrl?.trim() ? variant.imageUrl : productImageUrl(product);

  const addToCart = (goToCart = false) => {
    add({
      productId: product.id,
      variantId: variant?.id,
      name: product.name,
      variantName: variant?.name,
      unitPrice,
      quantity: qty,
      image: mainImage || undefined,
      showPriceInCatalog: product.showPriceInCatalog,
    });
    toast.success("Adicionado ao carrinho");
    if (goToCart) navigate(`/loja/${tenant.slug}/carrinho`);
  };

  return (
    <div className="container py-6">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDescription} />
        {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}
      </Helmet>
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5">
        <ChevronLeft className="h-3.5 w-3.5" /> Voltar
      </button>

      <div className="grid lg:grid-cols-2 gap-8 lg:gap-14">
        <div className="rounded-bento overflow-hidden border border-border/60 bg-muted aspect-square shadow-card">
          {mainImage ? (
            <img src={mainImage} alt={product.name} className="h-full w-full object-cover" />
          ) : null}
        </div>

        <div>
          <h1 className="font-sans text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] text-balance">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StorefrontProductPrice product={product} baseUnitPrice={baseUnitPrice} hero />
            {productPageUrl ? (
              <ProductShareButton iconOnly productUrl={productPageUrl} productName={product.name} className="h-10 w-10" />
            ) : null}
          </div>
          <p className="mt-5 text-muted-foreground leading-relaxed max-w-full break-words [overflow-wrap:anywhere] whitespace-pre-wrap">
            {product.description}
          </p>

          {product.variants && product.variants.length > 0 && (
            <div className="mt-7">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Opções</div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    type="button"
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
