import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { buildPaymentTableSchema } from "@/schemas/payment.table.schema";
import { useStore } from "@/contexts/StoreContext";
import { orderService, paymentService, storeUsersService } from "@/service";
import type { Payment } from "@/types/payment";
import { toast } from "sonner";
import { useEvolution } from "@/hooks/use-evolution";
import { downloadPaymentInstallmentReceiptPdf, downloadPaymentReceiptPdf } from "@/lib/pdf/downloadPaymentReceipt";
import { documentsService } from "@/service";
import { arrayBufferToBase64Pdf } from "@/lib/pdf/pdfBinary";

export default function AdminRecebimentos() {
  const navigate = useNavigate();
  const { store } = useStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [receivedByFilterId, setReceivedByFilterId] = useState("");
  const [teamUsers, setTeamUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [busyDownloadPaymentIds, setBusyDownloadPaymentIds] = useState<Record<string, boolean>>({});
  const [busyWhatsappPaymentIds, setBusyWhatsappPaymentIds] = useState<Record<string, boolean>>({});
  const ev = useEvolution();

  const fetchPayments = useCallback(async () => {
    if (!store?.id) return;
    setIsLoading(true);
    try {
      const res = await paymentService.findPayments(
        store.id,
        receivedByFilterId ? { receivedById: receivedByFilterId } : undefined,
      );
      setPayments(res.data ?? []);
    } catch (e) {
      console.error(e);
      toast.error("Erro ao carregar recebimentos.");
    } finally {
      setIsLoading(false);
    }
  }, [store?.id, receivedByFilterId]);

  useEffect(() => {
    if (!store?.id) return;
    void storeUsersService.list(store.id).then((res) => {
      setTeamUsers(
        (res.data ?? []).map((u) => ({ id: u.id, name: u.name })),
      );
    });
  }, [store?.id]);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  const filtered = useMemo(() => {
    const q = searchParam.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) => {
      const orderData = p.order ?? p.accountsReceivable?.order;
      const code =
        typeof orderData === "object" && orderData && "code" in orderData
          ? String((orderData as { code: string }).code)
          : "";
      const customer =
        p.order?.customer?.name ??
        p.accountsReceivable?.customer?.name ??
        "";
      const installmentLabel = p.accountsReceivableInfo?.installment
        ? `parcela ${p.accountsReceivableInfo.installment}`
          : "";
      const haystack = `${code} ${customer} ${installmentLabel}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [payments, searchParam]);

  const getOrderData = useCallback(
    async (payment: Payment) => {
      const order = payment.order ?? payment.accountsReceivable?.order;
      if (!order?.id) return null;
      const res = await orderService.findOrder(order.id);
      return res.data ?? order;
    },
    [],
  );

  const handleDownloadReceipt = useCallback(
    async (payment: Payment) => {
      if (busyDownloadPaymentIds[payment.id]) return;
      try {
        setBusyDownloadPaymentIds((prev) => ({ ...prev, [payment.id]: true }));
        const installmentId = payment.accountsReceivableInfo?.id;
        const receiptTemplate = store?.config?.templateReceiptModel;
        if (installmentId) {
          await downloadPaymentInstallmentReceiptPdf(
            installmentId,
            receiptTemplate,
          );
        } else {
          const orderId =
            payment.order?.id ?? (await getOrderData(payment))?.id;
          if (!orderId) {
            toast.error("Pedido não encontrado para este recebimento.");
            return;
          }
          await downloadPaymentReceiptPdf(orderId, receiptTemplate);
        }
      } catch (e) {
        console.error(e);
        toast.error("Erro ao baixar comprovante.");
      } finally {
        setBusyDownloadPaymentIds((prev) => ({ ...prev, [payment.id]: false }));
      }
    },
    [busyDownloadPaymentIds, getOrderData, store?.config?.templateReceiptModel],
  );

  const handleSendReceiptWhatsapp = useCallback(
    async (payment: Payment) => {
      if (busyWhatsappPaymentIds[payment.id]) return;
      if (!ev.isConfigured) {
        toast.error("WhatsApp da loja não conectado.");
        return;
      }
      try {
        setBusyWhatsappPaymentIds((prev) => ({ ...prev, [payment.id]: true }));
        const order = await getOrderData(payment);
        const customerWhatsapp =
          order?.customer?.whatsapp ??
          payment.accountsReceivableInfo?.accounts_receivable?.customer?.whatsapp;
        if (!customerWhatsapp) {
          toast.error("Cliente sem WhatsApp cadastrado.");
          return;
        }
        const installmentId = payment.accountsReceivableInfo?.id;
        if (!installmentId && !order?.id) {
          toast.error("Não foi possível identificar os dados deste recebimento.");
          return;
        }
        const { buffer, filename } = installmentId
          ? await documentsService.getRecebimentoIntallmentPdf(installmentId)
          : await documentsService.getRecebimentoPdf(order.id);
        const base64 = await arrayBufferToBase64Pdf(buffer);
        const ok = await ev.sendMedia(customerWhatsapp, {
          mediatype: "document",
          mimetype: "application/pdf",
          media: base64,
          fileName: filename,
          caption: installmentId
            ? `Comprovante de pagamento — parcela ${payment.accountsReceivableInfo?.installment ?? ""}`.trim()
            : `Comprovante de pagamento — pedido #${order?.code ?? ""}`.trim(),
        });
        if (ok) toast.success("Comprovante enviado pelo WhatsApp.");
      } catch (e) {
        console.error(e);
        toast.error("Erro ao enviar comprovante.");
      } finally {
        setBusyWhatsappPaymentIds((prev) => ({ ...prev, [payment.id]: false }));
      }
    },
    [busyWhatsappPaymentIds, ev, getOrderData],
  );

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
          <h2 className="font-sans text-3xl md:text-4xl font-bold tracking-tight">
            Recebimentos
          </h2>
          <p className="text-sm text-muted-foreground">
            Histórico de pagamentos registrados nesta loja (somente leitura).
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] max-w-md flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchParam}
            onChange={(e) => setSearchParam(e.target.value)}
            placeholder="Buscar por pedido ou cliente"
            className="pl-8 h-10 rounded-full border-border/80 bg-card"
          />
        </div>
        <select
          value={receivedByFilterId}
          onChange={(e) => setReceivedByFilterId(e.target.value)}
          className="h-10 rounded-full border border-input bg-background px-4 text-sm max-w-[220px]"
          title="Filtrar por quem recebeu"
        >
          <option value="">Quem recebeu (todos)</option>
          {teamUsers.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          size="sm"
          className="h-10 shrink-0 rounded-full"
          onClick={() => void fetchPayments()}
          disabled={isLoading}
        >
          Atualizar
        </Button>
      </div>

      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <CrudDataTable
          data={filtered}
          schema={buildPaymentTableSchema()}
          getRowId={(row) => row.id}
          getActions={(row) => [
            {
              label: busyDownloadPaymentIds[row.id] ? "Gerando comprovante..." : "Emitir / baixar comprovante",
              onClick: () => void handleDownloadReceipt(row),
            },
            ...(ev.isConfigured
              ? [{
                label:
                  ev.isSending || busyWhatsappPaymentIds[row.id]
                    ? "Enviando WhatsApp..."
                    : "Enviar via WhatsApp",
                onClick: () => void handleSendReceiptWhatsapp(row),
              }]
              : []),
          ]}
          emptyMessage="Nenhum recebimento encontrado"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
