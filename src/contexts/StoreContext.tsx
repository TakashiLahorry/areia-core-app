import { StoreService } from "@/service/store.service";
import { Store } from "@/types/store";
import { apiClient } from "@/service/api";
import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
} from "react";
import { storeService } from "@/service";

interface StoreContextType {
    store: Store | null;
    isLoading: boolean;
    error: string | null;
    setStore: React.Dispatch<React.SetStateAction<Store | null>>;
    loadStoresByTenant: (tenantId: string) => Promise<void>;
    refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [store, setStore] = useState<Store | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadStoresByTenant = useCallback(
        async (tenantId: string) => {
            if (!tenantId) {
                setError("Tenant ID não fornecido");
                return;
            }

            setIsLoading(true);
            setError(null);

            try {
                const response = await storeService.findStores(tenantId);

                if (response.data && response.data.length > 0) {
                    setStore(response.data[0]);
                } else {
                    setError("Nenhuma loja encontrada para este tenant");
                    setStore(null);
                }
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "Erro ao carregar lojas";
                setError(errorMessage);
                console.error("Erro ao carregar stores:", err);
            } finally {
                setIsLoading(false);
            }
        },
        [],
    );

    const refreshStore = useCallback(async () => {
        if (!store?.id) return;
        try {
            const response = await storeService.findStore(store.id);
            if (response.data) setStore(response.data);
        } catch (err) {
            console.error("Erro ao recarregar loja:", err);
        }
    }, [store?.id]);

    const value = {
        store,
        isLoading,
        error,
        setStore,
        loadStoresByTenant,
        refreshStore,
    };

    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
    const context = useContext(StoreContext);
    if (context === undefined) {
        throw new Error("useStore must be used within a StoreProvider");
    }
    return context;
}
