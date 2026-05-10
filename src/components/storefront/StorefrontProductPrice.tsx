import { Badge } from "@/components/ui/badge";
import { formatBRL, formatCatalogUnitPrice } from "@/lib/format";
import { applyCategoryPromoToUnitPrice, categoryPromoPercent } from "@/lib/category-promo-price";
import type { Product } from "@/types/product";
import { cn } from "@/lib/utils";

type Props = {
  product: Pick<Product, "showPriceInCatalog" | "category">;
  baseUnitPrice: number;
  className?: string;
  large?: boolean;
  /** Página do produto — tipografia maior. */
  hero?: boolean;
};

export function StorefrontProductPrice({ product, baseUnitPrice, className, large, hero }: Props) {
  const pct = categoryPromoPercent(product.category);
  const finalUnit = applyCategoryPromoToUnitPrice(baseUnitPrice, product);
  const showPromo = pct > 0 && product.showPriceInCatalog !== false;

  if (product.showPriceInCatalog === false) {
    return (
      <div
        className={cn(
          hero
            ? "text-2xl sm:text-3xl font-semibold"
            : large
              ? "text-base sm:text-lg font-semibold"
              : "text-sm font-semibold",
          className,
        )}
      >
        {formatCatalogUnitPrice(baseUnitPrice, false)}
      </div>
    );
  }

  if (!showPromo) {
    return (
      <div
        className={cn(
          hero
            ? "text-2xl sm:text-3xl font-semibold tabular-nums"
            : large
              ? "text-base sm:text-lg font-semibold tabular-nums"
              : "text-sm font-semibold tabular-nums",
          className,
        )}
      >
        {formatBRL(baseUnitPrice)}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span
        className={cn(
          "text-muted-foreground line-through tabular-nums",
          hero ? "text-lg sm:text-xl" : large ? "text-sm" : "text-xs",
        )}
      >
        {formatBRL(baseUnitPrice)}
      </span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          hero ? "text-2xl sm:text-3xl" : large ? "text-base sm:text-lg" : "text-sm",
        )}
      >
        {formatBRL(finalUnit)}
      </span>
      <Badge
        variant="secondary"
        className="text-[10px] h-5 px-1.5 font-semibold text-destructive border-destructive/25 bg-destructive/10"
      >
        -{Math.round(pct)}%
      </Badge>
    </div>
  );
}
