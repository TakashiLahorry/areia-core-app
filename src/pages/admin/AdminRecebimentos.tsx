import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { buildPaymentTableSchema } from "@/schemas/payment.table.schema";
import { useStore } from "@/contexts/StoreContext";
import { paymentService } from "@/service";
import type { Payment } from "@/types/payment";
import { toast } from "sonner";

export default function AdminRecebimentos() {
  const navigate = useNavigate();
  const { store } = useStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");

  const fetchPayments = useCallback(async () => {
    if (!store?.id) return;
    setIsLoading(true);
    try {
      const res = await paymentService.findPayments(store.id);
      setPayments(res.data ?? []);
    } catch (e) {
      console.error(e);
      toast.error("Erro ao carregar recebimentos.");
    } finally {
      setIsLoading(false);
    }
  }, [store?.id]);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  const filtered = useMemo(() => {
    const q = searchParam.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) => {
      const code =
        typeof p.order === "object" && p.order && "code" in p.order
          ? String((p.order as { code: string }).code)
          : "";
      const customer =
        typeof p.order === "object" && p.order && "customer" in p.order
          ? String((p.order as { customer?: { name?: string } }).customer?.name ?? "")
          : "";
      const haystack = `${code} ${customer}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [payments, searchParam]);

  return (
    <div className="space-y-5 w-full max-w-[1400px]">
      <div className="flex flex-wrap items-start gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/admin/pdv")}
          aria-label="Voltar ao PDV"
          className="shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Recebimentos
          </h2>
          <p className="text-sm text-muted-foreground">
            Histórico de pagamentos registrados nesta loja (somente leitura).
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-3 border-b border-border flex flex-wrap gap-3 justify-between items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchParam}
              onChange={(e) => setSearchParam(e.target.value)}
              placeholder="Buscar por pedido ou cliente"
              className="pl-8 h-9"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchPayments()}
            disabled={isLoading}
          >
            Atualizar
          </Button>
        </div>

        <CrudDataTable
          data={filtered}
          schema={buildPaymentTableSchema()}
          getRowId={(row) => row.id}
          emptyMessage="Nenhum recebimento encontrado"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
