import { usePublicStore } from "@/contexts/PublicStoreContext";
import { categoryService, productService } from "@/service";
import type { Category } from "@/types/category";
import type { Product } from "@/types/product";
import { useCallback, useEffect, useState } from "react";

export function useStorefrontCatalog() {
  const { store } = usePublicStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!store?.id) {
      setProducts([]);
      setCategories([]);
      return;
    }
    setIsLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        productService.findProducts(store.id),
        categoryService.findCategories(store.id),
      ]);
      setProducts(Array.isArray(pRes.data) ? pRes.data : []);
      setCategories(Array.isArray(cRes.data) ? cRes.data : []);
    } catch (e) {
      console.error(e);
      setProducts([]);
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  }, [store?.id]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return { products, categories, isLoading, refetch: fetchAll };
}
