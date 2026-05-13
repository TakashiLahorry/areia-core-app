import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Socket } from "socket.io-client";
import { toast } from "sonner";
import type { Order } from "@/types/order";
import type { PaymentForm } from "@/types/payment-form";
import type { CreatePaymentDto } from "@/types/payment";
import type { AccountsReceivableInfo } from "@/types/accounts-receivable-info";
import { accountsReceivableInfoService, orderService, paymentFormService, paymentService } from "@/service";
import { createPixRealtimeSocket, subscribePixStatus } from "@/service/pix-realtime.service";
import { useStore } from "@/contexts/StoreContext";
import type { PaymentWithPix, PixGatewayStatus, PixPaymentData } from "@/types/pix-payment";

type PixFlowState = "idle" | "pending" | "approved" | "error" | "timeout";

const PIX_CONTEXT_STORAGE_KEY = "admin-payment:pix-context";
const PIX_POLL_INTERVAL_MS = 4000;
const PIX_POLL_TIMEOUT_MS = 10 * 60 * 1000;
const PIX_SOCKET_RECONNECT_DELAY_MS = 2500;
const MAX_NETWORK_RETRIES = 3;

interface PersistedPixContext {
  paymentId: string;
  orderId?: string;
  installmentId?: string;
  startedAt: number;
  pix: PixPaymentData;
}

function mapPixUiStatus(status?: PixGatewayStatus): PixFlowState {
  const normalized = String(status ?? "").toLowerCase();
  if (normalized === "approved") return "approved";
  if (["rejected", "cancelled", "expired", "failed"].includes(normalized)) return "error";
  return "pending";
}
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
  const [pixFlowState, setPixFlowState] = useState<PixFlowState>("idle");
  const [pixPaymentData, setPixPaymentData] = useState<PixPaymentData | null>(null);
  const [pixPaymentLocalId, setPixPaymentLocalId] = useState<string>("");
  const [pixStartedAt, setPixStartedAt] = useState<number>(0);
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixStatusText, setPixStatusText] = useState("Aguardando confirmacao...");
  const pollTimerRef = useRef<number | null>(null);
  const pixSocketRef = useRef<Socket | null>(null);
  const unwatchSocketPaymentRef = useRef<(() => void) | null>(null);
  const networkRetryRef = useRef(0);

  const resetPixRuntime = useCallback(() => {
    setPixFlowState("idle");
    setPixPaymentData(null);
    setPixPaymentLocalId("");
    setPixStartedAt(0);
    setShowPixModal(false);
    setPixStatusText("Aguardando confirmacao...");
    networkRetryRef.current = 0;
  }, []);

  const clearPixPolling = useCallback(() => {
    if (pollTimerRef.current) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const clearPixRealtime = useCallback(() => {
    if (unwatchSocketPaymentRef.current) {
      unwatchSocketPaymentRef.current();
      unwatchSocketPaymentRef.current = null;
    }

    if (pixSocketRef.current) {
      pixSocketRef.current.disconnect();
      pixSocketRef.current = null;
    }
  }, []);

  const clearPixContext = useCallback(() => {
    localStorage.removeItem(PIX_CONTEXT_STORAGE_KEY);
  }, []);

  const persistPixContext = useCallback((ctx: PersistedPixContext) => {
    localStorage.setItem(PIX_CONTEXT_STORAGE_KEY, JSON.stringify(ctx));
  }, []);

  const finalizePixSuccess = useCallback(() => {
    setPixFlowState("approved");
    setPixStatusText("Pagamento PIX aprovado!");
    clearPixPolling();
    clearPixContext();
    setShowPixModal(false);
    setShowConfirmDialog(false);
    setShowPostReceiptDialog(true);
    clearPixRealtime();
    toast.success("Pagamento PIX confirmado.");
    console.info("[pix] payment approved");
  }, [clearPixContext, clearPixPolling, clearPixRealtime]);

  const scheduleNextPoll = useCallback((fn: () => void, delay = PIX_POLL_INTERVAL_MS) => {
    clearPixPolling();
    pollTimerRef.current = window.setTimeout(fn, delay);
  }, [clearPixPolling]);

  const pollPixStatus = useCallback(async (paymentId: string, startedAt: number) => {
    try {
      const elapsed = Date.now() - startedAt;
      if (elapsed >= PIX_POLL_TIMEOUT_MS) {
        setPixFlowState("timeout");
        setPixStatusText("Tempo limite atingido. Voce pode continuar aguardando ou fechar.");
        clearPixPolling();
        console.info("[pix] polling timeout");
        return;
      }

      const res = await paymentService.findPayment(paymentId);
      const data = res.data as PaymentWithPix;
      const nextPix = data?.pix;
      const nextStatus = mapPixUiStatus(nextPix?.status ?? data?.status);
      networkRetryRef.current = 0;

      if (nextPix) setPixPaymentData(nextPix);
      setPixStatusText(nextStatus === "pending" ? "Aguardando confirmacao..." : nextStatus === "approved" ? "Pagamento PIX aprovado!" : "Pagamento nao aprovado.");

      if (nextStatus === "approved") {
        finalizePixSuccess();
        return;
      }

      if (nextStatus === "error") {
        setPixFlowState("error");
        clearPixPolling();
        clearPixContext();
        console.info("[pix] payment not approved", nextPix?.status ?? data?.status);
        return;
      }

      setPixFlowState("pending");
      scheduleNextPoll(() => {
        void pollPixStatus(paymentId, startedAt);
      });
    } catch (error) {
      networkRetryRef.current += 1;
      const retryCount = networkRetryRef.current;
      if (retryCount > MAX_NETWORK_RETRIES) {
        setPixFlowState("error");
        setPixStatusText("Falha ao consultar status do PIX. Tente novamente.");
        clearPixPolling();
        console.error("[pix] polling failed", error);
        return;
      }

      const backoffDelay = PIX_POLL_INTERVAL_MS * retryCount;
      setPixStatusText("Falha de rede. Tentando novamente...");
      scheduleNextPoll(() => {
        void pollPixStatus(paymentId, startedAt);
      }, backoffDelay);
    }
  }, [clearPixContext, clearPixPolling, finalizePixSuccess, scheduleNextPoll]);

  const startPixRealtimeWatch = useCallback((paymentId: string, startedAt: number) => {
    clearPixRealtime();

    const socket = createPixRealtimeSocket();
    pixSocketRef.current = socket;

    const subscribeToPayment = () => {
      if (unwatchSocketPaymentRef.current) {
        unwatchSocketPaymentRef.current();
      }

      unwatchSocketPaymentRef.current = subscribePixStatus(socket, paymentId, (event) => {
        const nextStatus = mapPixUiStatus(event?.status ?? undefined);
        networkRetryRef.current = 0;

        if (nextStatus === "approved") {
          setPixStatusText("Pagamento PIX aprovado!");
          finalizePixSuccess();
          return;
        }

        if (nextStatus === "error") {
          setPixFlowState("error");
          setPixStatusText("Pagamento nao aprovado.");
          clearPixPolling();
          clearPixContext();
          return;
        }

        setPixFlowState("pending");
        setPixStatusText("Aguardando confirmacao...");
      });
    };

    socket.on("connect", () => {
      setPixStatusText("Conectado ao acompanhamento em tempo real.");
      subscribeToPayment();
    });

    socket.on("disconnect", () => {
      setPixStatusText("Conexao em tempo real perdida. Revalidando status...");
      scheduleNextPoll(() => {
        void pollPixStatus(paymentId, startedAt);
      }, PIX_SOCKET_RECONNECT_DELAY_MS);
    });

    socket.on("connect_error", () => {
      setPixStatusText("Falha no canal em tempo real. Revalidando status...");
      scheduleNextPoll(() => {
        void pollPixStatus(paymentId, startedAt);
      }, PIX_SOCKET_RECONNECT_DELAY_MS);
    });

    socket.connect();
  }, [clearPixContext, clearPixPolling, clearPixRealtime, finalizePixSuccess, pollPixStatus, scheduleNextPoll]);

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
          setDiscountType("fixed");
          setDiscountValue(0);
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

  useEffect(() => {
    let cancelled = false;
    if (!orderId && !accountsReceivableInfoId) {
      clearPixPolling();
      resetPixRuntime();
      clearPixContext();
      return;
    }

    const raw = localStorage.getItem(PIX_CONTEXT_STORAGE_KEY);
    if (!raw) {
      clearPixPolling();
      resetPixRuntime();
      return;
    }

    void (async () => {
      try {
        const parsed = JSON.parse(raw) as PersistedPixContext;
        if (!parsed.paymentId || !parsed.pix) {
          clearPixContext();
          clearPixPolling();
          resetPixRuntime();
          return;
        }

        const urlOrderMatches = Boolean(orderId) && parsed.orderId === orderId;
        const urlInstallmentMatches =
          Boolean(accountsReceivableInfoId) &&
          parsed.installmentId === accountsReceivableInfoId;

        if (!urlOrderMatches && !urlInstallmentMatches) {
          clearPixContext();
          clearPixPolling();
          resetPixRuntime();
          return;
        }

        const paymentRes = await paymentService.findPayment(parsed.paymentId);
        if (cancelled) return;
        const payment = paymentRes.data as PaymentWithPix;
        const paymentOrderId = payment?.order?.id;
        const paymentInstallmentId = payment?.accountsReceivableInfo?.id;

        const backendOrderMatches = Boolean(orderId) && paymentOrderId === orderId;
        const backendInstallmentMatches =
          Boolean(accountsReceivableInfoId) &&
          paymentInstallmentId === accountsReceivableInfoId;

        if (!backendOrderMatches && !backendInstallmentMatches) {
          clearPixContext();
          clearPixPolling();
          resetPixRuntime();
          return;
        }

        if (!payment?.pix) {
          clearPixContext();
          clearPixPolling();
          resetPixRuntime();
          return;
        }

        const resumedStartedAt = Number(parsed.startedAt) || Date.now();
        setPixPaymentLocalId(parsed.paymentId);
        setPixPaymentData(payment.pix);
        setPixStartedAt(resumedStartedAt);
        setPixFlowState("pending");
        setPixStatusText("Retomando acompanhamento do PIX...");
        setShowPixModal(true);
        startPixRealtimeWatch(parsed.paymentId, resumedStartedAt);
      } catch {
        if (cancelled) return;
        clearPixContext();
        clearPixPolling();
        resetPixRuntime();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    accountsReceivableInfoId,
    clearPixContext,
    clearPixPolling,
    orderId,
    pollPixStatus,
    resetPixRuntime,
    startPixRealtimeWatch,
  ]);

  useEffect(() => {
    return () => {
      clearPixPolling();
      clearPixRealtime();
    };
  }, [clearPixPolling, clearPixRealtime]);

  const activeForms = useMemo(() => paymentForms.filter((f) => f.isActive), [paymentForms]);

  const baseTotal = resolvedInstallment
    ? Number(resolvedInstallment.totalAmount ?? resolvedInstallment.amount ?? 0)
    : Number(resolvedOrder?.total ?? resolvedOrder?.subtotal ?? 0);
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
  const canReceive =
    paymentSplits.length > 0 && totalReceived + 0.005 >= finalAmount;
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
    if (!canReceive) {
      toast.error("O valor recebido não pode ser menor que o total a receber.");
      return;
    }
    setShowConfirmDialog(true);
  }, [canReceive]);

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

      let response: Awaited<ReturnType<typeof paymentService.createPayment>> | null = null;
      if (resolvedInstallment?.id) {
        response = await paymentService.receiveInstallment(resolvedInstallment.id, payload);
      } else {
        const paymentTargetOrderId = resolvedOrder?.id;
        if (!paymentTargetOrderId) {
          toast.error("Não foi possível identificar o pedido para registrar o recebimento.");
          return;
        }
        response = await paymentService.createPayment(paymentTargetOrderId, payload);
      }
      if (!response) return;

      const paymentData = response.data as PaymentWithPix;
      if (paymentData?.pix) {
        const startedAt = Date.now();
        const localPaymentId = paymentData.id;
        const initialPixState = mapPixUiStatus(paymentData.pix.status ?? paymentData.status);
        if (!localPaymentId) {
          toast.error("Pagamento PIX criado sem id local para acompanhamento.");
          return;
        }
        if (initialPixState === "approved") {
          finalizePixSuccess();
          return;
        }
        if (initialPixState === "error") {
          toast.error("Pagamento PIX retornou como nao aprovado.");
          return;
        }

        setPixPaymentData(paymentData.pix);
        setPixPaymentLocalId(localPaymentId);
        setPixStartedAt(startedAt);
        setPixFlowState(initialPixState);
        setPixStatusText("Aguardando confirmacao...");
        setShowPixModal(true);
        persistPixContext({
          paymentId: localPaymentId,
          orderId: resolvedOrder?.id,
          installmentId: resolvedInstallment?.id,
          startedAt,
          pix: paymentData.pix,
        });
        console.info("[pix] payment created", {
          paymentId: localPaymentId,
          gatewayPaymentId: paymentData.pix.paymentId,
          provider: paymentData.pix.provider,
        });
        startPixRealtimeWatch(localPaymentId, startedAt);
        toast.info("PIX gerado. Aguardando confirmacao do pagamento.");
      } else {
        toast.success("Recebimento registrado!");
        setShowConfirmDialog(false);
        setShowPostReceiptDialog(true);
      }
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
    persistPixContext,
    finalizePixSuccess,
    startPixRealtimeWatch,
  ]);

  const handleCopyPixCode = useCallback(async () => {
    if (!pixPaymentData?.qrCode) return;
    try {
      await navigator.clipboard.writeText(pixPaymentData.qrCode);
      toast.success("Codigo PIX copiado.");
      console.info("[pix] code copied");
    } catch (error) {
      console.error("[pix] copy failed", error);
      toast.error("Nao foi possivel copiar o codigo PIX.");
    }
  }, [pixPaymentData?.qrCode]);

  const handleOpenPixTicket = useCallback(() => {
    if (!pixPaymentData?.ticketUrl) return;
    window.open(pixPaymentData.ticketUrl, "_blank", "noopener,noreferrer");
  }, [pixPaymentData?.ticketUrl]);

  const handleClosePixModal = useCallback(() => {
    setShowPixModal(false);
    clearPixPolling();
    clearPixRealtime();
    clearPixContext();
  }, [clearPixContext, clearPixPolling, clearPixRealtime]);

  const handleRetryPixPolling = useCallback(() => {
    if (!pixPaymentLocalId || !pixStartedAt) return;
    setPixFlowState("pending");
    setPixStatusText("Retomando acompanhamento do PIX...");
    networkRetryRef.current = 0;
    startPixRealtimeWatch(pixPaymentLocalId, pixStartedAt);
    scheduleNextPoll(() => {
      void pollPixStatus(pixPaymentLocalId, pixStartedAt);
    }, PIX_SOCKET_RECONNECT_DELAY_MS);
  }, [pixPaymentLocalId, pixStartedAt, pollPixStatus, scheduleNextPoll, startPixRealtimeWatch]);

  const handleCancelPixReceiving = useCallback(async () => {
    if (!pixPaymentLocalId) return;
    try {
      clearPixPolling();
      clearPixRealtime();
      await paymentService.cancelPixPayment(pixPaymentLocalId);
      setPixFlowState("error");
      setPixStatusText("Recebimento PIX cancelado.");
      clearPixContext();
      toast.success("Recebimento PIX cancelado.");
      console.info("[pix] payment canceled", { paymentId: pixPaymentLocalId });
    } catch (error) {
      console.error("[pix] cancel failed", error);
      toast.error("Nao foi possivel cancelar o recebimento PIX.");
      handleRetryPixPolling();
    }
  }, [clearPixContext, clearPixPolling, clearPixRealtime, handleRetryPixPolling, pixPaymentLocalId]);

  const handleRegeneratePix = useCallback(async () => {
    if (!pixPaymentLocalId) return;
    try {
      clearPixPolling();
      clearPixRealtime();
      const res = await paymentService.regeneratePixPayment(pixPaymentLocalId);
      const paymentData = res.data as PaymentWithPix;
      if (!paymentData?.pix) {
        toast.error("Nao foi possivel gerar um novo QR PIX.");
        return;
      }
      const startedAt = Date.now();
      setPixPaymentData(paymentData.pix);
      setPixStartedAt(startedAt);
      setPixFlowState("pending");
      setPixStatusText("Novo PIX gerado. Aguardando confirmacao...");
      persistPixContext({
        paymentId: pixPaymentLocalId,
        orderId: resolvedOrder?.id,
        installmentId: resolvedInstallment?.id,
        startedAt,
        pix: paymentData.pix,
      });
      networkRetryRef.current = 0;
      startPixRealtimeWatch(pixPaymentLocalId, startedAt);
      toast.success("Novo PIX gerado com sucesso.");
      console.info("[pix] payment regenerated", {
        paymentId: pixPaymentLocalId,
        gatewayPaymentId: paymentData.pix.paymentId,
      });
    } catch (error) {
      console.error("[pix] regenerate failed", error);
      toast.error("Nao foi possivel gerar novo PIX.");
    }
  }, [
    clearPixPolling,
    clearPixRealtime,
    persistPixContext,
    pixPaymentLocalId,
    resolvedInstallment?.id,
    resolvedOrder?.id,
    startPixRealtimeWatch,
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
    showPixModal,
    setShowPixModal,
    pixFlowState,
    pixPaymentData,
    pixStatusText,
    handleCopyPixCode,
    handleOpenPixTicket,
    handleClosePixModal,
    handleRetryPixPolling,
    handleCancelPixReceiving,
    handleRegeneratePix,
    baseTotal,
    discountAmount,
    finalAmount,
    totalReceived,
    isBalanced,
    canReceive,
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
