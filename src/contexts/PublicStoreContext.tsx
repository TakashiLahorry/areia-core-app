import { storeService } from "@/service";
import type { Store } from "@/types/store";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useParams } from "react-router-dom";

interface PublicStoreContextValue {
  store: Store | null;
  isLoading: boolean;
  error: string | null;
  slug: string | null;
  refreshStore: () => Promise<void>;
}

const PublicStoreContext = createContext<PublicStoreContextValue | undefined>(undefined);

export function PublicStoreProvider({ children }: { children: ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const [store, setStore] = useState<Store | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) {
      setStore(null);
      setError("missing_slug");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await storeService.findStoreBySlug(slug);
      console.log(res.data);
      const data = res.data;
      if (data?.id) {
        setStore(data);
        setError(null);
      } else {
        setStore(null);
        setError("not_found");
      }
    } catch {
      setStore(null);
      setError("not_found");
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const value: PublicStoreContextValue = {
    store,
    isLoading,
    error,
    slug: slug ?? null,
    refreshStore: load,
  };

  return (
    <PublicStoreContext.Provider value={value}>{children}</PublicStoreContext.Provider>
  );
}

export function usePublicStore() {
  const ctx = useContext(PublicStoreContext);
  if (!ctx) {
    throw new Error("usePublicStore deve ser usado dentro de PublicStoreProvider");
  }
  return ctx;
}
