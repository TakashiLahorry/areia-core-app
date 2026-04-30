import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CURRENT_TENANT_ID, getOrdersByTenant } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { formatCurrencyMasked, parseCurrencyMaskedToCents } from "@/lib/currencyMask";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, Trash2, Check } from "lucide-react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

interface PaymentMethod {
  id: string;
  type: "cash" | "credit" | "debit" | "pix" | "other";
  amount: number;
  notes?: string;
}

const PAYMENT_TYPES = {
  cash: "Dinheiro",
  credit: "Crédito",
  debit: "Débito",
  pix: "PIX",
  other: "Outro",
};

export default function AdminPayment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const isFromPDV = searchParams.get("source") === "pdv";
  const pdvTotal = Number(searchParams.get("total") || 0);
  const pdvSubtotal = Number(searchParams.get("subtotal") || pdvTotal);
  const pdvDiscountType = (searchParams.get("discountType") as "percent" | "fixed" | null) || "percent";
  const pdvDiscountValue = Number(searchParams.get("discountValue") || 0);
  const pdvCustomerName = searchParams.get("customerName") || "Consumidor";
  const pdvCustomerPhone = searchParams.get("customerPhone") || "";
  const pdvCustomerEmail = searchParams.get("customerEmail") || "";
  const orders = getOrdersByTenant(CURRENT_TENANT_ID);
  const order = orders.find(o => o.id === orderId);
  
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(isFromPDV ? pdvDiscountType : "percent");
  const [discountValue, setDiscountValue] = useState(isFromPDV ? pdvDiscountValue : 0);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [newPaymentType, setNewPaymentType] = useState<"cash" | "credit" | "debit" | "pix" | "other">("cash");
  const [newPaymentAmount, setNewPaymentAmount] = useState(0);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const baseTotal = order?.total || (isFromPDV ? pdvSubtotal : 0);
  const discountAmount = discountType === "percent"
    ? Math.round(baseTotal * (discountValue / 100))
    : Math.min(baseTotal, discountValue);
  const finalAmount = useMemo(() => {
    return baseTotal - discountAmount;
  }, [baseTotal, discountAmount]);

  const totalPaymentReceived = useMemo(() => {
    return paymentMethods.reduce((sum, pm) => sum + pm.amount, 0);
  }, [paymentMethods]);

  const isBalanced = totalPaymentReceived === finalAmount && paymentMethods.length > 0;
  const difference = finalAmount - totalPaymentReceived;

  const handleAddPayment = () => {
    if (newPaymentAmount <= 0) {
      toast.error("Informe um valor válido");
      return;
    }

    const newPayment: PaymentMethod = {
      id: `${Date.now()}`,
      type: newPaymentType,
      amount: newPaymentAmount,
    };

    setPaymentMethods([...paymentMethods, newPayment]);
    setNewPaymentType("cash");
    setNewPaymentAmount(0);
  };

  const handleRemovePayment = (id: string) => {
    setPaymentMethods(paymentMethods.filter(pm => pm.id !== id));
  };

  const handleFinalize = () => {
    if (!isBalanced) {
      toast.error("O valor recebido deve corresponder ao total");
      return;
    }

    setShowConfirmDialog(true);
  };

  const handleConfirmPayment = () => {
    toast.success("Recebimento finalizado!");
    setShowConfirmDialog(false);
    setTimeout(() => navigate("/admin/pedidos"), 500);
  };

  if (!order && !isFromPDV) {
    return (
      <div className="space-y-5 max-w-2xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin/pedidos")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h2 className="font-display text-2xl font-bold">Recebimento</h2>
        </div>
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground mb-4">Pedido não encontrado</p>
          <Button variant="outline" onClick={() => navigate("/admin/pedidos")}>
            Voltar aos pedidos
          </Button>
        </div>
      </div>
    );
  }

  return (
      <div className="space-y-5 max-w-[1400px]">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/admin/pedidos")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="font-display text-2xl font-bold">Recebimento</h2>
          <p className="text-sm text-muted-foreground">
            {order ? `Pedido ${order.code}` : "Pedido criado no PDV"}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr,380px] gap-5">
        {/* Resumo e Desconto */}
        <div className="space-y-5">
          {/* Informações do Pedido */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Cliente</div>
              <div className="font-medium">{order?.customer.name || pdvCustomerName}</div>
              <div className="text-sm text-muted-foreground">{order?.customer.phone || pdvCustomerPhone || "—"}</div>
              {(order?.customer.email || pdvCustomerEmail) && (
                <div className="text-sm text-muted-foreground">{order?.customer.email || pdvCustomerEmail}</div>
              )}
            </div>

            <div className="border-t border-border pt-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">Itens do pedido</div>
              <ul className="space-y-2">
                {(order?.items || []).map((item, idx) => (
                  <li key={idx} className="flex justify-between text-sm">
                    <span>{item.name} × {item.quantity}</span>
                    <span className="tabular-nums">{formatBRL(item.unitPrice * item.quantity)}</span>
                  </li>
                ))}
                {!order && (
                  <li className="text-sm text-muted-foreground">Itens vindos do PDV.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Valores e Desconto */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatBRL(baseTotal)}</span>
            </div>
            
            <div>
              <label className="text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">Desconto</label>
              <div className="grid grid-cols-[120px,1fr,auto] gap-2">
                <Select value={discountType} onValueChange={(value: "percent" | "fixed") => setDiscountType(value)}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">%</SelectItem>
                    <SelectItem value="fixed">R$</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type={discountType === "percent" ? "number" : "text"}
                  min="0"
                  max={discountType === "percent" ? "100" : undefined}
                  step={discountType === "percent" ? "1" : undefined}
                  value={discountType === "percent" ? discountValue : formatCurrencyMasked(discountValue)}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (discountType === "percent") {
                      setDiscountValue(Math.max(0, Math.min(100, Number(raw) || 0)));
                    } else {
                      setDiscountValue(parseCurrencyMaskedToCents(raw));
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

          {/* Formas de Pagamento */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <h3 className="font-semibold">Formas de recebimento</h3>
            
            <div className="space-y-2">
              {paymentMethods.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">Nenhuma forma de pagamento adicionada</p>
              ) : (
                paymentMethods.map((pm) => (
                  <div key={pm.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                    <div>
                      <div className="font-medium text-sm">{PAYMENT_TYPES[pm.type]}</div>
                      <div className="text-xs text-muted-foreground">{formatBRL(pm.amount)}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => handleRemovePayment(pm.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>

            {/* Adicionar Nova Forma */}
            <div className="border-t border-border pt-4 space-y-3">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Adicionar forma de pagamento</div>
              
              <div className="space-y-3">
                <Select value={newPaymentType} onValueChange={(value: any) => setNewPaymentType(value)}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PAYMENT_TYPES).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Valor (R$)"
                    value={formatCurrencyMasked(newPaymentAmount)}
                    onChange={(e) => setNewPaymentAmount(parseCurrencyMaskedToCents(e.target.value))}
                    className="h-10 flex-1"
                  />
                  <Button
                    size="icon"
                    className="h-10 w-10"
                    onClick={handleAddPayment}
                    disabled={newPaymentAmount <= 0}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar com Resumo */}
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
                <span className={`tabular-nums font-medium ${totalPaymentReceived === 0 ? "text-muted-foreground" : totalPaymentReceived < finalAmount ? "text-warning" : totalPaymentReceived > finalAmount ? "text-destructive" : "text-success"}`}>
                  {formatBRL(totalPaymentReceived)}
                </span>
              </div>

              {difference !== 0 && (
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className={`text-sm ${difference > 0 ? "text-warning" : "text-success"}`}>
                    {difference > 0 ? "Faltam" : "Sobram"} {formatBRL(Math.abs(difference))}
                  </span>
                  <Badge variant={difference > 0 ? "outline" : "secondary"}>
                    {difference > 0 ? "Incompleto" : "Excesso"}
                  </Badge>
                </div>
              )}

              {isBalanced && (
                <div className="flex items-center gap-2 pt-2 border-t border-border text-success">
                  <Check className="h-4 w-4" />
                  <span className="text-sm font-medium">Valores balanceados</span>
                </div>
              )}
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="space-y-2 pt-4 border-t border-border">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => navigate("/admin/pedidos")}
            >
              Cancelar
            </Button>
            <Button
              className="w-full"
              disabled={!isBalanced}
              onClick={handleFinalize}
            >
              Finalizar recebimento
            </Button>
          </div>
        </aside>
      </div>

      {/* Dialog de Confirmação */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar recebimento</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2 mt-4">
                <div className="flex justify-between text-sm">
                  <span>Pedido</span>
                  <span className="font-medium">{order?.code || "PDV"}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total com desconto</span>
                  <span className="font-medium tabular-nums">{formatBRL(finalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Formas de pagamento</span>
                  <span className="font-medium">{paymentMethods.length}</span>
                </div>
              </div>
              <p className="mt-4 text-sm">Este recebimento será registrado e o pedido será marcado como finalizado.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmPayment}>
            Confirmar recebimento
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
