import type { Product } from "@/types/product";
import type { ProductVariant } from "@/types/product-variant";

export function parsePdvQuantityPrefix(raw: string): { qty: number; term: string } {
  const t = raw.trim();

  const m = t.match(/^(\d+)\*(.+)$/);
  if (!m) return { qty: 1, term: t };

  const qty = Math.max(1, parseInt(m[1], 10) || 1);
  const term = (m[2] ?? "").trim();

  return { qty, term };
}

export function findProductOrVariantByBarCode(
  products: Product[],
  code: string,
): { product: Product; variant?: ProductVariant } | null {
  const t = code.trim();
  if (!t) return null;
  for (const p of products) {
    const variantHit = p.variants?.find((va) => (va.barCode ?? "").trim() === t);
    if (variantHit) return { product: p, variant: variantHit };
    if ((p.barCode ?? "").trim() === t) return { product: p };
  }
  return null;
}

export function pdvProductsMatchingSearch(products: Product[], termRaw: string): Product[] {
  const termRawTrim = termRaw.trim().toLowerCase();
  const termBarcode = termRaw.trim();
  if (!termRawTrim && !termBarcode) return [];

  return products.filter((p) => {
    if (termRawTrim && p.name.toLowerCase().includes(termRawTrim)) return true;
    if ((p.barCode ?? "").trim() && (p.barCode ?? "").trim() === termBarcode) return true;
    return !!p.variants?.some((v) => (v.barCode ?? "").trim() === termBarcode);
  });
}
