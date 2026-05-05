import { usePublicStore } from "@/contexts/PublicStoreContext";
import { productService } from "@/service";
import type { Product } from "@/types/product";
import { useCallback, useEffect, useState } from "react";

export function useStorefrontProduct(productId: string | undefined) {
  const { store } = usePublicStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchProduct = useCallback(async () => {
    if (!store?.id || !productId) {
      setProduct(null);
      return;
    }
    setIsLoading(true);
    try {
      const res = await productService.findProduct(productId);
      const p = res.data;
      if (!p) {
        setProduct(null);
        return;
      }
      const storeRef = p.store as string | { id?: string } | undefined;
      const sid =
        typeof storeRef === "string" ? storeRef : storeRef?.id;
      // Muitas APIs não populam `store` no GET do produto; só rejeitamos se vier outro id explícito.
      if (sid && sid !== store.id) {
        setProduct(null);
        return;
      }
      setProduct(p);
    } catch (e) {
      console.error(e);
      setProduct(null);
    } finally {
      setIsLoading(false);
    }
  }, [store?.id, productId]);

  useEffect(() => {
    void fetchProduct();
  }, [fetchProduct]);

  return { product, isLoading, refetch: fetchProduct };
}
