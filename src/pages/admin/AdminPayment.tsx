import { formatBRL } from "@/lib/format";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { downloadPaymentInstallmentReceiptPdf, downloadPaymentReceiptPdf } from "@/lib/pdf/downloadPaymentReceipt";
import { documentsService } from "@/service";
import { arrayBufferToBase64Pdf } from "@/lib/pdf/pdfBinary";
import { useEvolution } from "@/hooks/use-evolution";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileDown, Loader2, Plus, Send } from "lucide-react";
import { toast } from "sonner";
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
import { useAdminPayment } from "@/hooks/use-admin-payment";
import { PixPaymentModal } from "@/components/payments/PixPaymentModal";

export default function AdminPayment() {
  const navigate = useNavigate();
  const {
    orderId,
    accountsReceivableInfoId,
    store,
    resolvedOrder,
    resolvedInstallment,
    loading,
    activeForms,
    discountType,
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
  } = useAdminPayment();
  const [isGeneratingReceiptPdf, setIsGeneratingReceiptPdf] = useState(false);
  const [isSendingReceiptWhatsapp, setIsSendingReceiptWhatsapp] = useState(false);

  const handleReceiptPdf = async (): Promise<boolean> => {
    if (!resolvedOrder?.id && !resolvedInstallment?.id) {
      toast.error("Finalize o recebimento para emitir o comprovante.");
      return false;
    }
    if (isGeneratingReceiptPdf) {
      return false;
    }
    try {
      setIsGeneratingReceiptPdf(true);
      const receiptTemplate = store?.config?.templateReceiptModel;
      if (resolvedInstallment?.id) {
        await downloadPaymentInstallmentReceiptPdf(
          resolvedInstallment.id,
          receiptTemplate,
        );
      } else {
        await downloadPaymentReceiptPdf(resolvedOrder!.id, receiptTemplate);
      }

      toast.success(
        receiptTemplate === "reduced"
          ? "Comprovante aberto para impressão (80mm)."
          : "PDF baixado.",
      );
      return true;
    } catch {
      toast.error("Não foi possível baixar o PDF.");
      return false;
    } finally {
      setIsGeneratingReceiptPdf(false);
    }
  };

  const ev = useEvolution();
  const handleSendReceiptWhatsapp = async (): Promise<boolean> => {
    if (!resolvedOrder?.id && !resolvedInstallment?.id) {
      toast.error("Finalize o recebimento para enviar o comprovante.");
      return false;
    }
    if (!ev.isConfigured) {
      toast.error("WhatsApp da loja não conectado.");
      return false;
    }
    if (!resolvedOrder.customer?.whatsapp) {
      toast.error("Cliente sem WhatsApp cadastrado.");
      return false;
    }
    if (isSendingReceiptWhatsapp) {
      return false;
    }
    try {
      setIsSendingReceiptWhatsapp(true);
      const { buffer, filename } = resolvedInstallment?.id
        ? await documentsService.getRecebimentoIntallmentPdf(resolvedInstallment.id)
        : await documentsService.getRecebimentoPdf(resolvedOrder!.id);
      const base64 = await arrayBufferToBase64Pdf(buffer);
      const ok = await ev.sendMedia(resolvedOrder.customer.whatsapp, {
        mediatype: "document",
        mimetype: "application/pdf",
        media: base64,
        fileName: filename,
        caption: `Comprovante de pagamento — pedido #${resolvedOrder.code}`,
      });
      if (ok) toast.success("Comprovante enviado pelo WhatsApp.");
      return ok;
    } catch (e) {
      console.error(e);
      toast.error("Erro ao enviar comprovante.");
      return false;
    } finally {
      setIsSendingReceiptWhatsapp(false);
    }
  };

  if (!orderId && !accountsReceivableInfoId) {
    return (
      <div className="space-y-5 max-w-2xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={backToOrders}>
            Voltar
          </Button>
          <h2 className="font-sans text-3xl md:text-4xl font-bold tracking-tight">Recebimento</h2>
        </div>
        <div className="rounded-bento border border-border/60 bg-card p-8 text-center shadow-card">
          <p className="text-muted-foreground mb-4">Informe um pedido para registrar o recebimento.</p>
          <Button variant="outline" onClick={backToOrders}>
            Voltar aos pedidos
          </Button>
        </div>
      </div>
    );
  }

  if (!store?.id || loading || (!resolvedOrder && !resolvedInstallment)) {
    return (
      <div className="flex items-center gap-3 py-12 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Carregando recebimento…
      </div>
    );
  }

  const order = resolvedOrder;
  const receivingInstallment = resolvedInstallment;
  const handleOpenOrderShortcut = () => {
    if (!order?.id) return;
    navigate(`/admin/pdv?editOrder=${order.id}`);
  };

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex flex-col sm:items-start justify-start gap-3">
        <Button variant="ghost" size="icon" className="px-2 shrink-0" onClick={backToOrders}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight">Recebimento</h2>
          <p className="text-sm text-muted-foreground">
            {receivingInstallment
              ? `Parcela ${receivingInstallment.installment}${order ? ` · Pedido ${order.code}` : ""}`
              : order
                ? `Pedido ${order.code}`
                : "Recebimento"}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr,380px] gap-5">
        <div className="space-y-5">
          <div className="rounded-bento border border-border/60 bg-card p-5 space-y-4 shadow-card">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                Cliente
              </div>
              <div className="font-medium">{order?.customer?.name ?? "—"}</div>
              <div className="text-sm text-muted-foreground">
                {order?.customer?.phone ?? "—"}
              </div>
              {order?.customer?.email ? (
                <div className="text-sm text-muted-foreground">{order?.customer?.email}</div>
              ) : null}
            </div>

            {receivingInstallment && (
              <div className="border-t border-border pt-4 text-sm space-y-1">
                <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                  Parcela selecionada
                </div>
                <div>Parcela: {receivingInstallment.installment}</div>
                <div>
                  Vencimento: {new Date(receivingInstallment.dueDate).toLocaleDateString("pt-BR")}
                </div>
                <div>
                  Status: {receivingInstallment.status === "paid" ? "Paga" : receivingInstallment.status === "overdue" ? "Em atraso" : "Pendente"}
                </div>
              </div>
            )}

            {receivingInstallment ? (
              <div className="border-t border-border pt-4">
                <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                  Atalho do pedido
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Para visualizar os itens e detalhes completos, abra o pedido no PDV.
                </p>
                <Button type="button" variant="outline" onClick={handleOpenOrderShortcut}>
                  Abrir pedido
                </Button>
              </div>
            ) : (
              <div className="border-t border-border pt-4">
                <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
                  Itens do pedido
                </div>
                <ul className="space-y-2">
                  {order?.items?.map((item) => (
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
            )}
          </div>

          <div className="rounded-bento border border-border/60 bg-card p-5 space-y-3 shadow-card">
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

          <div className="rounded-bento border border-border/60 bg-card p-5 space-y-4 shadow-card">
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
                    key={row.key}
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
                      onClick={() => handleRemoveSplit(row.key)}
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
                      {f.name}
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

        <aside className="rounded-bento border border-border/60 bg-card p-5 h-fit lg:sticky lg:top-20 space-y-4 shadow-card">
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
                  className={`tabular-nums font-medium ${totalReceived === 0
                    ? "text-muted-foreground"
                    : totalReceived < finalAmount - 0.005
                      ? "text-warning"
                      : "text-success"
                    }`}
                >
                  {formatBRL(totalReceived)}
                </span>
              </div>

              {Math.abs(difference) >= 0.005 && (
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span
                    className={`text-sm ${difference > 0 ? "text-warning" : "text-success"
                      }`}
                  >
                    {difference > 0 ? "Faltam" : "Troco"}{" "}
                    {formatBRL(Math.abs(difference))}
                  </span>
                  <Badge variant={difference > 0 ? "outline" : "secondary"}>
                    {difference > 0 ? "Incompleto" : "Troco"}
                  </Badge>
                </div>
              )}

              {(isBalanced || canReceive) && (
                <div className="flex items-center gap-2 pt-2 border-t border-border text-success text-sm font-medium">
                  {isBalanced ? "Valores balanceados" : "Valor suficiente (com troco)"}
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
              disabled={!canReceive || !activeForms.length}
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
                  <span className="font-medium">{order?.code ?? "—"}</span>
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

      <AlertDialog open={showPostReceiptDialog} onOpenChange={setShowPostReceiptDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Recebimento finalizado</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja emitir o comprovante agora?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Button
              variant="secondary"
              className="w-full gap-2"
              type="button"
              disabled={isGeneratingReceiptPdf || isSendingReceiptWhatsapp}
              onClick={async () => {
                const ok = await handleReceiptPdf();
                if (ok) finishPaymentFlow();
              }}
            >
              {isGeneratingReceiptPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}{" "}
              {isGeneratingReceiptPdf ? "Gerando comprovante..." : "Imprimir / Baixar comprovante"}
            </Button>
            {ev.isConfigured && (
              <Button
                variant="outline"
                className="w-full gap-2"
                type="button"
                disabled={ev.isSending || isSendingReceiptWhatsapp || isGeneratingReceiptPdf}
                onClick={async () => {
                  const ok = await handleSendReceiptWhatsapp();
                  if (ok) finishPaymentFlow();
                }}
              >
                <Send className="h-4 w-4" />
                {ev.isSending || isSendingReceiptWhatsapp ? "Enviando..." : "Enviar via WhatsApp"}
              </Button>
            )}
            <Button variant="ghost" className="w-full" type="button" onClick={finishPaymentFlow}>
              Agora não
            </Button>
          </div>
          <AlertDialogCancel onClick={finishPaymentFlow}>Fechar</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>

      <PixPaymentModal
        open={showPixModal}
        canClose={pixFlowState !== "pending"}
        pix={pixPaymentData}
        uiStatus={pixFlowState === "idle" ? "pending" : pixFlowState}
        statusText={pixStatusText}
        onClose={handleClosePixModal}
        onCopyCode={() => { void handleCopyPixCode(); }}
        onOpenTicket={handleOpenPixTicket}
        onRegeneratePix={handleRegeneratePix}
        onCancelReceiving={handleCancelPixReceiving}
      />
    </div>
  );
}
