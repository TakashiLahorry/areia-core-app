import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { useLicense } from "@/contexts/LicenseContext";
import { useStore } from "@/contexts/StoreContext";
import { storeReplicationService } from "@/service";
import { getUserFacingApiMessage } from "@/lib/api-error";
import {
  REPLICATION_PHASE_LABELS,
  REPLICATION_PHASE_ORDER,
  type ReplicationPhase,
  type ReplicationPhaseResult,
} from "@/types/store-replication";
import {
  ReplicationProgressDialog,
  type ReplicationDialogState,
} from "@/components/admin/ReplicationProgressDialog";

export default function AdminStoreReplication() {
  const { user } = useAuth();
  const { hasFeature } = useLicense();
  const { stores, refreshStoresList, store: activeStore } = useStore();

  const [sourceStoreId, setSourceStoreId] = useState("");
  const [destinationStoreId, setDestinationStoreId] = useState("");
  const [replicateCategories, setReplicateCategories] = useState(true);
  const [replicateProducts, setReplicateProducts] = useState(true);
  const [replicateCustomers, setReplicateCustomers] = useState(true);
  const [replicatePaymentForms, setReplicatePaymentForms] = useState(true);
  const [replicatePaymentPlans, setReplicatePaymentPlans] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogState, setDialogState] = useState<ReplicationDialogState>({
    status: "idle",
  });

  const multiStoreEnabled = hasFeature("multiStore");

  useEffect(() => {
    if (!user?.tenant) return;
    void refreshStoresList(user.tenant);
  }, [user?.tenant, refreshStoresList]);

  useEffect(() => {
    if (!activeStore?.id || sourceStoreId) return;
    setSourceStoreId(activeStore.id);
  }, [activeStore?.id, sourceStoreId]);

  useEffect(() => {
    if (!replicateCategories && replicateProducts) {
      setReplicateProducts(false);
    }
  }, [replicateCategories, replicateProducts]);

  const storeOptions = useMemo(
    () => stores.map((s) => ({ id: s.id, name: s.name })),
    [stores],
  );

  const selectedPhases = useMemo(() => {
    const phases: ReplicationPhase[] = [];
    if (replicateCategories) phases.push("categories");
    if (replicateProducts) phases.push("products");
    if (replicateCustomers) phases.push("customers");
    if (replicatePaymentForms) phases.push("paymentForms");
    if (replicatePaymentPlans) phases.push("paymentPlans");
    return phases;
  }, [
    replicateCategories,
    replicateProducts,
    replicateCustomers,
    replicatePaymentForms,
    replicatePaymentPlans,
  ]);

  const canSubmit =
    sourceStoreId &&
    destinationStoreId &&
    sourceStoreId !== destinationStoreId &&
    selectedPhases.length > 0 &&
    dialogState.status !== "running";

  const runReplication = useCallback(async () => {
    if (!canSubmit) return;

    const ordered = REPLICATION_PHASE_ORDER.filter((p) => selectedPhases.includes(p));
    const totals = { created: 0, updated: 0, skipped: 0 };
    const allErrors: string[] = [];
    const phaseResults: ReplicationPhaseResult[] = [];

    setDialogOpen(true);
    setDialogState({
      status: "running",
      progress: 0,
      currentPhase: ordered[0],
      message: "Preparando replicação...",
    });

    try {
      for (let i = 0; i < ordered.length; i++) {
        const phase = ordered[i];
        setDialogState({
          status: "running",
          progress: Math.round((i / ordered.length) * 100),
          currentPhase: phase,
          message: `Replicando ${REPLICATION_PHASE_LABELS[phase].toLowerCase()}...`,
        });

        const res = await storeReplicationService.runPhase({
          sourceStoreId,
          destinationStoreId,
          phase,
        });

        const data = res.data;
        if (!data) {
          throw new Error("Resposta inválida do servidor.");
        }

        phaseResults.push(data);
        totals.created += data.created;
        totals.updated += data.updated;
        totals.skipped += data.skipped;
        allErrors.push(...data.errors);

        setDialogState({
          status: "running",
          progress: Math.round(((i + 1) / ordered.length) * 100),
          currentPhase: phase,
          message: `${REPLICATION_PHASE_LABELS[phase]}: ${data.created} criados, ${data.updated} atualizados.`,
        });
      }

      const summary = `${totals.created} criados, ${totals.updated} atualizados${
        totals.skipped > 0 ? `, ${totals.skipped} ignorados` : ""
      }.`;

      if (allErrors.length > 0) {
        setDialogState({
          status: "success",
          progress: 100,
          message: "Replicação concluída com avisos.",
          summary,
          warnings: allErrors,
        });
        toast.warning("Replicação concluída com avisos.");
        console.warn("Replication warnings:", allErrors);
      } else {
        setDialogState({
          status: "success",
          progress: 100,
          message: "Replicação concluída com sucesso.",
          summary,
        });
        toast.success("Dados replicados com sucesso.");
      }
    } catch (e) {
      console.error(e);
      const detail = getUserFacingApiMessage(e);
      setDialogState({
        status: "error",
        progress: 0,
        message: "Falha na replicação.",
        detail,
      });
      toast.error(detail);
    }
  }, [canSubmit, destinationStoreId, selectedPhases, sourceStoreId]);

  if (!multiStoreEnabled) {
    return <Navigate to="/admin/configuracoes" replace />;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/admin/configuracoes" aria-label="Voltar para configurações">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Replicação entre lojas</h1>
          <p className="text-sm text-muted-foreground">
            Copie categorias, produtos, clientes, formas e planos de pagamento entre lojas.
            Itens já replicados serão atualizados.
          </p>
        </div>
      </div>

      <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Loja de origem</Label>
            <Select value={sourceStoreId} onValueChange={setSourceStoreId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a origem" />
              </SelectTrigger>
              <SelectContent>
                {storeOptions.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Loja de destino</Label>
            <Select value={destinationStoreId} onValueChange={setDestinationStoreId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o destino" />
              </SelectTrigger>
              <SelectContent>
                {storeOptions
                  .filter((s) => s.id !== sourceStoreId)
                  .map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          <Label>Dados para replicar</Label>
          <p className="text-xs text-muted-foreground">
            Ordem: categorias → produtos → clientes → formas de pagamento → planos de
            pagamento. Produtos exigem categorias replicadas antes.
          </p>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={replicateCategories}
                onCheckedChange={(v) => setReplicateCategories(v === true)}
              />
              Categorias
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={replicateProducts}
                onCheckedChange={(v) => setReplicateProducts(v === true)}
                disabled={!replicateCategories}
              />
              Produtos
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={replicateCustomers}
                onCheckedChange={(v) => setReplicateCustomers(v === true)}
              />
              Clientes
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={replicatePaymentForms}
                onCheckedChange={(v) => setReplicatePaymentForms(v === true)}
              />
              Formas de pagamento
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={replicatePaymentPlans}
                onCheckedChange={(v) => setReplicatePaymentPlans(v === true)}
              />
              Planos de pagamento
            </label>
          </div>
          {!replicateCategories && replicateProducts ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Para replicar produtos, marque também categorias.
            </p>
          ) : null}
        </div>

        <Button
          type="button"
          className="gap-2"
          disabled={!canSubmit}
          onClick={() => void runReplication()}
        >
          <Copy className="h-4 w-4" />
          Iniciar replicação
        </Button>
      </section>

      <ReplicationProgressDialog
        open={dialogOpen}
        state={dialogState}
        onClose={() => {
          setDialogOpen(false);
          setDialogState({ status: "idle" });
        }}
      />
    </div>
  );
}
