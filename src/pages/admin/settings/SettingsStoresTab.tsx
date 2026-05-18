import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLicense } from "@/contexts/LicenseContext";
import { useStore } from "@/contexts/StoreContext";
import { storeService } from "@/service";
import { getUserFacingApiMessage } from "@/lib/api-error";
import type { Store } from "@/types/store";
import { Link } from "react-router-dom";
import { Copy, Loader2, Plus, Store as StoreIcon } from "lucide-react";

export default function SettingsStoresTab() {
  const { user } = useAuth();
  const { license, hasFeature } = useLicense();
  const { store: currentStore, stores, refreshStoresList, selectStore } = useStore();
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newStoreName, setNewStoreName] = useState("");
  const [creating, setCreating] = useState(false);

  const maxStores = Math.max(1, license?.features?.maxStores ?? 1);
  const multiStoreEnabled = hasFeature("multiStore");
  const canCreateMore = stores.length < maxStores;

  const refreshList = useCallback(async () => {
    if (!user?.tenant) return;
    setLoading(true);
    try {
      await refreshStoresList(user.tenant);
    } catch (e) {
      console.error(e);
      toast.error(getUserFacingApiMessage(e));
    } finally {
      setLoading(false);
    }
  }, [user?.tenant, refreshStoresList]);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  const handleCreate = async () => {
    const name = newStoreName.trim();
    if (!name || !user?.tenant) return;

    setCreating(true);
    try {
      const res = await storeService.createStore(user.tenant, { name });
      toast.success("Loja criada com sucesso.");
      setNewStoreName("");
      setDialogOpen(false);
      await refreshStoresList(user.tenant);
      if (res.data?.id) {
        await selectStore(res.data.id);
      }
    } catch (e) {
      console.error(e);
      toast.error(getUserFacingApiMessage(e));
    } finally {
      setCreating(false);
    }
  };

  const rows = useMemo(() => stores, [stores]);

  if (!multiStoreEnabled) {
    return (
      <p className="text-sm text-muted-foreground">
        O recurso multi-loja não está habilitado na licença desta conta.
      </p>
    );
  }

  return (
    <div className="space-y-5 w-full max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            Cadastre e gerencie as lojas da conta. Limite da licença:{" "}
            <span className="font-medium text-foreground">{stores.length}</span> de{" "}
            <span className="font-medium text-foreground">{maxStores}</span>.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5" disabled={!canCreateMore}>
              <Plus className="h-4 w-4" /> Nova loja
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Nova loja</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-store-name">Nome da loja</Label>
                <Input
                  id="new-store-name"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  placeholder="Ex.: Loja Centro"
                />
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={creating || !newStoreName.trim()}
                onClick={() => void handleCreate()}
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Criando...
                  </>
                ) : (
                  "Criar loja"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
          <Loader2 className="h-4 w-4 animate-spin" />
          Carregando lojas...
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma loja cadastrada.</p>
      ) : null}

      {rows.length >= 2 ? (
        <div className="rounded-lg border border-dashed border-border/80 bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Replicação de dados</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Copie categorias, produtos, clientes, formas e planos de pagamento entre lojas.
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5 shrink-0" asChild>
            <Link to="/admin/configuracoes/replicacao">
              <Copy className="h-3.5 w-3.5" />
              Abrir replicação
            </Link>
          </Button>
        </div>
      ) : null}

      {!loading && rows.length > 0 ? (
        <ul className="space-y-2">
          {rows.map((row: Store) => (
            <li
              key={row.id}
              className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                row.id === currentStore?.id
                  ? "border-primary/50 bg-primary/5"
                  : "border-border"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <StoreIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="font-medium truncate">{row.name}</p>
                  <p className="text-xs text-muted-foreground font-mono truncate">
                    /loja/{row.slug}
                  </p>
                </div>
              </div>
              {row.id === currentStore?.id ? (
                <span className="text-xs font-medium text-primary shrink-0">Ativa no painel</span>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void selectStore(row.id)}
                >
                  Selecionar
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
