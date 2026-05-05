import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import type { Order } from "@/types/order";
import type { PaymentForm } from "@/types/payment-form";
import { orderService, paymentFormService, paymentService } from "@/service";
import { useStore } from "@/contexts/StoreContext";
import type { PaymentReceiptInput } from "@/lib/pdf/paymentReceiptTemplate";

export interface PaymentSplitLine {
  /** Chave apenas para lista React / remoção local; o backend define ids ao registrar o pagamento. */
  key: string;
  paymentFormId: string;
  amount: number;
}

function nextSplitKey() {
  return `split:${Date.now()}:${Math.random().toString(36).slice(2, 9)}`;
}

export function useAdminPayment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { store } = useStore();
  const orderId = searchParams.get("orderId");

  const [resolvedOrder, setResolvedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentForms, setPaymentForms] = useState<PaymentForm[]>([]);
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplitLine[]>([]);
  const [newFormId, setNewFormId] = useState<string>("");
  const [newAmount, setNewAmount] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showPostReceiptDialog, setShowPostReceiptDialog] = useState(false);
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
        setDiscountType(orderData.discountType === "percentage" ? "percent" : "fixed");
        setDiscountValue(Number(orderData.discount) || 0);
        const firstActive = forms.find((f) => f.isActive)?.id ?? forms[0]?.id ?? "";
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

  const activeForms = useMemo(() => paymentForms.filter((f) => f.isActive), [paymentForms]);

  const baseTotal = resolvedOrder?.subtotal ?? resolvedOrder?.total ?? 0;
  const discountAmount =
    discountType === "percent"
      ? Math.round(baseTotal * (discountValue / 100) * 100) / 100
      : Math.min(baseTotal, Math.max(0, discountValue));
  const finalAmount = Math.max(0, Number((baseTotal - discountAmount).toFixed(2)));

  const totalReceived = useMemo(
    () => paymentSplits.reduce((s, row) => Number((s + row.amount).toFixed(4)), 0),
    [paymentSplits],
  );

  const isBalanced =
    paymentSplits.length > 0 && Math.abs(totalReceived - finalAmount) < 0.005;
  const difference = finalAmount - totalReceived;

  const handleDiscountTypeChange = useCallback((next: "percent" | "fixed") => {
    setDiscountType(next);
    setDiscountValue(0);
  }, []);

  const handleAddSplit = useCallback(() => {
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
        key: nextSplitKey(),
        paymentFormId: newFormId,
        amount: Number(amountParsed.toFixed(2)),
      },
    ]);
    setNewAmount("");
  }, [newAmount, newFormId]);

  const handleRemoveSplit = useCallback((key: string) => {
    setPaymentSplits((prev) => prev.filter((row) => row.key !== key));
  }, []);

  const handleFinalizeClick = useCallback(() => {
    if (!isBalanced) {
      toast.error("O valor recebido deve corresponder ao total");
      return;
    }
    setShowConfirmDialog(true);
  }, [isBalanced]);

  const handleConfirmPayment = useCallback(async () => {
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
      setShowPostReceiptDialog(true);
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível registrar o recebimento.");
    } finally {
      setSubmitting(false);
    }
  }, [
    resolvedOrder,
    discountType,
    discountValue,
    finalAmount,
    totalReceived,
    paymentSplits,
  ]);

  const backToOrders = useCallback(() => navigate("/admin/pedidos"), [navigate]);
  const finishPaymentFlow = useCallback(() => {
    setShowPostReceiptDialog(false);
    navigate("/admin/pedidos");
  }, [navigate]);

  const pfLabel = useCallback(
    (id: string) => paymentForms.find((f) => f.id === id)?.name ?? "—",
    [paymentForms],
  );

  const receiptPayload = useMemo<PaymentReceiptInput | null>(() => {
    if (!resolvedOrder || !store?.name || paymentSplits.length === 0) return null;
    return {
      storeName: store.name,
      orderCode: resolvedOrder.code,
      customerName: resolvedOrder.customer?.name ?? "—",
      finalAmount,
      totalReceived,
      discountAmount,
      lines: paymentSplits.map((row) => ({
        label: pfLabel(row.paymentFormId),
        amount: row.amount,
      })),
      isPreview: false,
    };
  }, [
    resolvedOrder,
    store?.name,
    paymentSplits,
    finalAmount,
    totalReceived,
    discountAmount,
    pfLabel,
  ]);

  return {
    orderId,
    store,
    resolvedOrder,
    loading,
    activeForms,
    paymentForms,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    paymentSplits,
    newFormId,
    setNewFormId,
    newAmount,
    setNewAmount,
    showConfirmDialog,
    setShowConfirmDialog,
    showPostReceiptDialog,
    setShowPostReceiptDialog,
    submitting,
    baseTotal,
    discountAmount,
    finalAmount,
    totalReceived,
    isBalanced,
    difference,
    handleDiscountTypeChange,
    handleAddSplit,
    handleRemoveSplit,
    handleFinalizeClick,
    handleConfirmPayment,
    backToOrders,
    finishPaymentFlow,
    pfLabel,
    receiptPayload,
  };
}
