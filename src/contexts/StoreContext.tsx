import { Store } from "@/types/store";
import React, {
    createContext,
    useContext,
    useState,
    useCallback,
} from "react";
import { storeService } from "@/service";

const selectedStoreKey = (tenantId: string) => `admin:selectedStore:${tenantId}`;

interface StoreContextType {
    store: Store | null;
    stores: Store[];
    isLoading: boolean;
    isSwitching: boolean;
    error: string | null;
    setStore: React.Dispatch<React.SetStateAction<Store | null>>;
    loadStoresByTenant: (
        tenantId: string,
        options?: {
            preferredStoreId?: string | null;
            restrictToStoreId?: string | null;
            /** Atualiza a lista sem loading global nem troca de loja ativa. */
            silent?: boolean;
        },
    ) => Promise<void>;
    refreshStoresList: (tenantId: string) => Promise<void>;
    selectStore: (storeId: string) => Promise<void>;
    refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [store, setStore] = useState<Store | null>(null);
    const [stores, setStores] = useState<Store[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSwitching, setIsSwitching] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const applyStoreSelection = useCallback(async (target: Store) => {
        setStore(target);
        if (target.tenant?.id) {
            localStorage.setItem(selectedStoreKey(target.tenant.id), target.id);
        }
    }, []);

    const loadStoresByTenant = useCallback(
        async (
            tenantId: string,
            options?: {
                preferredStoreId?: string | null;
                restrictToStoreId?: string | null;
                silent?: boolean;
            },
        ) => {
            if (!tenantId) {
                setError("Tenant ID não fornecido");
                return;
            }

            const silent = options?.silent === true;
            if (!silent) {
                setIsLoading(true);
            }
            setError(null);

            try {
                const response = await storeService.findStores(tenantId);
                let list = response.data ?? [];
                if (options?.restrictToStoreId) {
                    list = list.filter((s) => s.id === options.restrictToStoreId);
                }

                if (list.length === 0) {
                    setStores([]);
                    if (!silent) {
                        setError("Nenhuma loja encontrada para este tenant");
                        setStore(null);
                    }
                    return;
                }

                setStores(list);

                if (silent) {
                    return;
                }

                const savedId = localStorage.getItem(selectedStoreKey(tenantId));
                const preferredId = options?.preferredStoreId ?? savedId;
                const selected =
                    list.find((s) => s.id === preferredId) ??
                    list.find((s) => s.id === options?.preferredStoreId) ??
                    list[0];

                await applyStoreSelection(selected);
            } catch (err) {
                const errorMessage =
                    err instanceof Error ? err.message : "Erro ao carregar lojas";
                if (!silent) {
                    setError(errorMessage);
                }
                console.error("Erro ao carregar stores:", err);
                throw err;
            } finally {
                if (!silent) {
                    setIsLoading(false);
                }
            }
        },
        [applyStoreSelection],
    );

    const refreshStoresList = useCallback(
        async (tenantId: string) => {
            await loadStoresByTenant(tenantId, { silent: true });
        },
        [loadStoresByTenant],
    );

    const selectStore = useCallback(
        async (storeId: string) => {
            if (!storeId || store?.id === storeId) return;

            setIsSwitching(true);
            setError(null);

            try {
                const fromList = stores.find((s) => s.id === storeId);
                if (fromList) {
                    await applyStoreSelection(fromList);
                    return;
                }

                const response = await storeService.findStore(storeId);
                if (!response.data) {
                    throw new Error("Loja não encontrada");
                }
                await applyStoreSelection(response.data);
                setStores((prev) => {
                    if (prev.some((s) => s.id === response.data!.id)) {
                        return prev.map((s) =>
                            s.id === response.data!.id ? response.data! : s,
                        );
                    }
                    return [...prev, response.data!];
                });
            } catch (err) {
                const errorMessage =
                    err instanceof Error ? err.message : "Erro ao trocar de loja";
                setError(errorMessage);
                console.error("Erro ao selecionar loja:", err);
                throw err;
            } finally {
                setIsSwitching(false);
            }
        },
        [applyStoreSelection, store?.id, stores],
    );

    const refreshStore = useCallback(async () => {
        if (!store?.id) return;
        try {
            const response = await storeService.findStore(store.id);
            if (response.data) {
                setStore(response.data);
                setStores((prev) =>
                    prev.map((s) => (s.id === response.data!.id ? response.data! : s)),
                );
            }
        } catch (err) {
            console.error("Erro ao recarregar loja:", err);
        }
    }, [store?.id]);

    const value = {
        store,
        stores,
        isLoading,
        isSwitching,
        error,
        setStore,
        loadStoresByTenant,
        refreshStoresList,
        selectStore,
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
