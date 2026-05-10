import type { Category } from "@/types/category";
import type { Product } from "@/types/product";

export function categoryPromoPercent(category?: Category | null): number {
  if (!category?.isPromo) return 0;
  const p = Number(category.promoDiscount);
  if (!p || Number.isNaN(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

/** Igual ao core: só aplica quando o produto exibe preço no catálogo. */
export function applyCategoryPromoToUnitPrice(
  basePrice: number,
  product: Pick<Product, "showPriceInCatalog"> & { category?: Category },
): number {
  if (product.showPriceInCatalog === false) return basePrice;
  const pct = categoryPromoPercent(product.category);
  if (pct <= 0) return basePrice;
  return Number((basePrice * (1 - pct / 100)).toFixed(2));
}
