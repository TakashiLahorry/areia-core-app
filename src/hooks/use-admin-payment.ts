import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import type { Order } from "@/types/order";
import type { PaymentForm } from "@/types/payment-form";
import type { CreatePaymentDto } from "@/types/payment";
import type { AccountsReceivableInfo } from "@/types/accounts-receivable-info";
import { accountsReceivableInfoService, orderService, paymentFormService, paymentService } from "@/service";
import { useStore } from "@/contexts/StoreContext";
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
  const accountsReceivableInfoId = searchParams.get("accountsReceivableInfoId");

  const [resolvedOrder, setResolvedOrder] = useState<Order | null>(null);
  const [resolvedInstallment, setResolvedInstallment] = useState<AccountsReceivableInfo | null>(null);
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
    if (!store?.id || (!orderId && !accountsReceivableInfoId)) {
      setLoading(false);
      setResolvedOrder(null);
      setResolvedInstallment(null);
      return;
    }

    void (async () => {
      setLoading(true);
      try {
        const pfRes = await paymentFormService.findPaymentForms(store.id);
        if (cancelled) return;
        const forms = pfRes.data ?? [];
        setPaymentForms(forms);
        const firstActive = forms.find((f) => f.isActive)?.id ?? forms[0]?.id ?? "";
        setNewFormId(firstActive);

        if (orderId) {
          const oRes = await orderService.findOrder(orderId);
          if (cancelled) return;
          const orderData = oRes.data;
          setResolvedInstallment(null);
          setResolvedOrder(orderData);
          setDiscountType(orderData.discountType === "percentage" ? "percent" : "fixed");
          setDiscountValue(Number(orderData.discount) || 0);
        } else if (accountsReceivableInfoId) {
          const instRes = await accountsReceivableInfoService.findAccountsReceivableInfo(accountsReceivableInfoId);
          if (cancelled) return;
          const installment = instRes.data;
          console.log(installment);
          setResolvedInstallment(installment);
          setDiscountType("fixed");
          setDiscountValue(0);

          const relatedOrderId = installment?.accounts_receivable?.order?.id;
          if (relatedOrderId) {
            const oRes = await orderService.findOrder(relatedOrderId);
            if (cancelled) return;
            setResolvedOrder(oRes.data ?? null);
          } else {
            setResolvedOrder(null);
          }
        }
      } catch (e) {
        console.error(e);
        toast.error("Erro ao carregar recebimento.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store?.id, orderId, accountsReceivableInfoId]);

  const activeForms = useMemo(() => paymentForms.filter((f) => f.isActive), [paymentForms]);

  const baseTotal = resolvedInstallment
    ? Number(resolvedInstallment.totalAmount ?? resolvedInstallment.amount ?? 0)
    : resolvedOrder?.subtotal ?? resolvedOrder?.total ?? 0;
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
    setSubmitting(true);
    try {
      const dt: "percentage" | "fixed" = discountType === "percent" ? "percentage" : "fixed";
      const discountPayload =
        discountType === "percent"
          ? Math.round(Number(discountValue) || 0)
          : Number(Number(discountValue).toFixed(2));
      const payload: CreatePaymentDto = {
        accountsReceivableInfo: resolvedInstallment?.id,
        discountType: dt,
        discount: discountPayload,
        totalPayable: finalAmount,
        totalPaid: totalReceived,
        change: Number(Math.max(0, totalReceived - finalAmount).toFixed(2)),
        paymentInfos: paymentSplits.map((row) => ({
          paymentForm: row.paymentFormId,
          amount: row.amount,
        })),
      };

      if (resolvedInstallment?.id) {
        await paymentService.receiveInstallment(resolvedInstallment.id, payload);
      } else {
        const paymentTargetOrderId = resolvedOrder?.id;
        if (!paymentTargetOrderId) {
          toast.error("Não foi possível identificar o pedido para registrar o recebimento.");
          return;
        }
        await paymentService.createPayment(paymentTargetOrderId, payload);
      }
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
    resolvedInstallment,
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

  return {
    orderId,
    accountsReceivableInfoId,
    store,
    resolvedOrder,
    resolvedInstallment,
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
  };
}
