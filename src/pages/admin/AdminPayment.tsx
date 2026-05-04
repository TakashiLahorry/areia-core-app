import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import type { Order } from "@/types/order";
import type { PaymentForm } from "@/types/payment-form";
import { orderService, paymentFormService, paymentService } from "@/service";
import { useStore } from "@/contexts/StoreContext";

interface SplitLine {
  id: string;
  paymentFormId: string;
  amount: number;
}

export default function AdminPayment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { store } = useStore();
  const orderId = searchParams.get("orderId");

  const [resolvedOrder, setResolvedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentForms, setPaymentForms] = useState<PaymentForm[]>([]);
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(
    "percent",
  );
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentSplits, setPaymentSplits] = useState<SplitLine[]>([]);
  const [newFormId, setNewFormId] = useState<string>("");
  const [newAmount, setNewAmount] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!store?.id || !orderId) {
      setLoading(false);
      setResolvedOrder(null);
      return;
    }

    void (async () => {
      setLoading(true);
      try {
        const [oRes, pfRes] = await Promise.all([
          orderService.findOrder(orderId),
          paymentFormService.findPaymentForms(store.id),
        ]);
        if (cancelled) return;
        const orderData = oRes.data;
        setResolvedOrder(orderData);
        const forms = pfRes.data ?? [];
        setPaymentForms(forms);
        setDiscountType(
          orderData.discountType === "percentage" ? "percent" : "fixed",
        );
        setDiscountValue(Number(orderData.discount) || 0);
        const firstActive =
          forms.find((f) => f.isActive)?.id ??
          forms[0]?.id ??
          "";
        setNewFormId(firstActive);
      } catch (e) {
        console.error(e);
        toast.error("Erro ao carregar pedido ou formas de pagamento.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store?.id, orderId]);

  const activeForms = useMemo(
    () => paymentForms.filter((f) => f.isActive),
    [paymentForms],
  );

  const baseTotal = resolvedOrder?.subtotal ?? resolvedOrder?.total ?? 0;
  const discountAmount =
    discountType === "percent"
      ? Math.round(baseTotal * (discountValue / 100) * 100) / 100
      : Math.min(baseTotal, Math.max(0, discountValue));
  const finalAmount = Math.max(0, Number((baseTotal - discountAmount).toFixed(2)));

  const totalReceived = useMemo(
    () =>
      paymentSplits.reduce(
        (s, row) =>
          Number((s + row.amount).toFixed(4)),
        0,
      ),
    [paymentSplits],
  );

  const isBalanced =
    paymentSplits.length > 0 &&
    Math.abs(totalReceived - finalAmount) < 0.005;

  const difference = finalAmount - totalReceived;

  const handleDiscountTypeChange = (next: "percent" | "fixed") => {
    setDiscountType(next);
    setDiscountValue(0);
  };

  const handleAddSplit = () => {
    const amountParsed = Number(newAmount.replace(",", "."));
    if (!newFormId) {
      toast.error("Cadastre e selecione uma forma de pagamento.");
      return;
    }
    if (!Number.isFinite(amountParsed) || amountParsed <= 0) {
      toast.error("Informe um valor válido");
      return;
    }
    setPaymentSplits((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        paymentFormId: newFormId,
        amount: Number(amountParsed.toFixed(2)),
      },
    ]);
    setNewAmount("");
  };

  const handleRemoveSplit = (id: string) => {
    setPaymentSplits((prev) => prev.filter((row) => row.id !== id));
  };

  const handleFinalizeClick = () => {
    if (!isBalanced) {
      toast.error("O valor recebido deve corresponder ao total");
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirmPayment = async () => {
    if (!resolvedOrder) return;
    setSubmitting(true);
    try {
      const dt = discountType === "percent" ? "percentage" : "fixed";
      const discountPayload =
        discountType === "percent"
          ? Math.round(Number(discountValue) || 0)
          : Number(Number(discountValue).toFixed(2));
      await paymentService.createPayment(resolvedOrder.id, {
        discountType: dt,
        discount: discountPayload,
        totalPayable: finalAmount,
        totalPaid: totalReceived,
        change: Number(Math.max(0, totalReceived - finalAmount).toFixed(2)),
        paymentInfos: paymentSplits.map((row) => ({
          paymentForm: row.paymentFormId,
          amount: row.amount,
        })),
      });
      toast.success("Recebimento registrado!");
      setShowConfirmDialog(false);
      setTimeout(() => navigate("/admin/pedidos"), 400);
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível registrar o recebimento.");
    } finally {
      setSubmitting(false);
    }
  };

  const backToOrders = () => navigate("/admin/pedidos");

  if (!orderId) {
    return (
      <div className="space-y-5 max-w-2xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={backToOrders}>
            Voltar
          </Button>
          <h2 className="font-display text-2xl font-bold">Recebimento</h2>
        </div>
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground mb-4">Informe um pedido para registrar o recebimento.</p>
          <Button variant="outline" onClick={backToOrders}>
            Voltar aos pedidos
          </Button>
        </div>
      </div>
    );
  }

  if (!store?.id || loading || !resolvedOrder) {
    return (
      <div className="flex items-center gap-3 py-12 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Carregando recebimento…
      </div>
    );
  }

  const order = resolvedOrder;
  const pfLabel = (id: string) =>
    paymentForms.find((f) => f.id === id)?.name ?? "—";

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={backToOrders}>
          Voltar
        </Button>
        <div>
          <h2 className="font-display text-2xl font-bold">Recebimento</h2>
          <p className="text-sm text-muted-foreground">Pedido {order.code}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr,380px] gap-5">
        <div className="space-y-5">
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                Cliente
              </div>
              <div className="font-medium">{order.customer?.name ?? "—"}</div>
              <div className="text-sm text-muted-foreground">
                {order.customer?.phone ?? "—"}
              </div>
              {order.customer?.email ? (
                <div className="text-sm text-muted-foreground">{order.customer.email}</div>
              ) : null}
            </div>

            <div className="border-t border-border pt-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
                Itens do pedido
              </div>
              <ul className="space-y-2">
                {order.items?.map((item) => (
                  <li key={item.id} className="flex justify-between text-sm">
                    <span>
                      {item.variant
                        ? `${item.product?.name ?? "Produto"} · ${item.variant.name}`
                        : item.product?.name ?? "Produto"}{" "}
                      × {item.quantity}
                    </span>
                    <span className="tabular-nums">{formatBRL(item.unitPrice * item.quantity)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatBRL(baseTotal)}</span>
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">
                Desconto
              </label>
              <div className="grid grid-cols-[120px,1fr,auto] gap-2">
                <Select
                  value={discountType}
                  onValueChange={(value: "percent" | "fixed") =>
                    handleDiscountTypeChange(value)
                  }
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">%</SelectItem>
                    <SelectItem value="fixed">R$</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  max={discountType === "percent" ? 100 : undefined}
                  step={discountType === "percent" ? 1 : 0.01}
                  value={discountValue}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const n = Number(raw);
                    if (discountType === "percent") {
                      setDiscountValue(Math.max(0, Math.min(100, n || 0)));
                    } else {
                      setDiscountValue(Math.max(0, n || 0));
                    }
                  }}
                  className="h-10"
                />
                <span className="text-sm font-medium whitespace-nowrap py-2">
                  -{formatBRL(discountAmount)}
                </span>
              </div>
            </div>

            <div className="flex justify-between text-lg font-semibold pt-2 border-t border-border">
              <span>Total a receber</span>
              <span className="tabular-nums">{formatBRL(finalAmount)}</span>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <h3 className="font-semibold">Formas de recebimento</h3>
            {activeForms.length === 0 ? (
              <p className="text-sm text-warning">
                Nenhuma forma de pagamento ativa. Cadastre em Configurações → Formas de pagamento.
              </p>
            ) : null}

            <div className="space-y-2">
              {paymentSplits.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">Nenhuma linha adicionada</p>
              ) : (
                paymentSplits.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30 gap-2"
                  >
                    <div>
                      <div className="font-medium text-sm">{pfLabel(row.paymentFormId)}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {formatBRL(row.amount)}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive shrink-0"
                      onClick={() => handleRemoveSplit(row.id)}
                    >
                      Remover
                    </Button>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Nova linha de pagamento
              </div>
              <Select value={newFormId} onValueChange={setNewFormId}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Forma de pagamento" />
                </SelectTrigger>
                <SelectContent>
                  {activeForms.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name} ({f.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Valor (R$)"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="h-10 flex-1"
                />
                <Button
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  onClick={handleAddSplit}
                  disabled={!activeForms.length}
                  type="button"
                  aria-label="Adicionar linha"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Você pode combinar várias formas (ex.: parte no Pix e parte em dinheiro) até igualar ao total.
              </p>
            </div>
          </div>
        </div>

        <aside className="rounded-lg border border-border bg-card p-5 h-fit lg:sticky lg:top-20 space-y-4">
          <div>
            <h3 className="font-semibold mb-4">Resumo de pagamento</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total a receber</span>
                <span className="tabular-nums font-medium">{formatBRL(finalAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total recebido</span>
                <span
                  className={`tabular-nums font-medium ${
                    totalReceived === 0
                      ? "text-muted-foreground"
                      : totalReceived < finalAmount - 0.005
                        ? "text-warning"
                        : totalReceived > finalAmount + 0.005
                          ? "text-destructive"
                          : "text-success"
                  }`}
                >
                  {formatBRL(totalReceived)}
                </span>
              </div>

              {Math.abs(difference) >= 0.005 && (
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span
                    className={`text-sm ${
                      difference > 0 ? "text-warning" : "text-success"
                    }`}
                  >
                    {difference > 0 ? "Faltam" : "Sobram"}{" "}
                    {formatBRL(Math.abs(difference))}
                  </span>
                  <Badge variant={difference > 0 ? "outline" : "secondary"}>
                    {difference > 0 ? "Incompleto" : "Excesso"}
                  </Badge>
                </div>
              )}

              {isBalanced && (
                <div className="flex items-center gap-2 pt-2 border-t border-border text-success text-sm font-medium">
                  Valores balanceados
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-border">
            <Button variant="outline" className="w-full" onClick={backToOrders}>
              Cancelar
            </Button>
            <Button
              className="w-full"
              disabled={!isBalanced || !activeForms.length}
              onClick={handleFinalizeClick}
              type="button"
            >
              Finalizar recebimento
            </Button>
          </div>
        </aside>
      </div>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar recebimento</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-muted-foreground">
                <div className="flex justify-between text-sm text-foreground mt-4">
                  <span>Pedido</span>
                  <span className="font-medium">{order.code}</span>
                </div>
                <div className="flex justify-between text-sm text-foreground">
                  <span>Total com desconto</span>
                  <span className="font-medium tabular-nums">{formatBRL(finalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm text-foreground">
                  <span>Linhas de pagamento</span>
                  <span className="font-medium">{paymentSplits.length}</span>
                </div>
                <p className="mt-4 text-sm">
                  Este recebimento será registrado conforme os valores por forma escolhida.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogCancel disabled={submitting}>Voltar</AlertDialogCancel>
          <AlertDialogAction onClick={(e) => { e.preventDefault(); void handleConfirmPayment(); }} disabled={submitting}>
            {submitting ? "Registrando…" : "Confirmar recebimento"}
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
