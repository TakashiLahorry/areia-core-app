import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PixPaymentData } from "@/types/pix-payment";
import { ExternalLink, Loader2 } from "lucide-react";

interface PixPaymentModalProps {
  open: boolean;
  canClose?: boolean;
  pix: PixPaymentData | null;
  uiStatus: "pending" | "approved" | "error" | "timeout";
  statusText: string;
  onClose: () => void;
  onCopyCode: () => void;
  onOpenTicket?: () => void;
  onRegeneratePix?: () => void;
  onCancelReceiving?: () => void;
}

function normalizeQrSrc(base64?: string) {
  if (!base64) return "";
  if (base64.startsWith("data:image")) return base64;
  return `data:image/png;base64,${base64}`;
}

export function PixPaymentModal({
  open,
  canClose = false,
  pix,
  uiStatus,
  statusText,
  onClose,
  onCopyCode,
  onOpenTicket,
  onRegeneratePix,
  onCancelReceiving,
}: PixPaymentModalProps) {
  const qrSrc = normalizeQrSrc(pix?.qrCodeBase64);
  const isWaiting = uiStatus === "pending";
  const isApproved = uiStatus === "approved";
  const isTimeout = uiStatus === "timeout";

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && canClose) onClose(); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Aguardando pagamento PIX</DialogTitle>
          <DialogDescription>
            Abra o app do banco, pague o PIX e aguarde a confirmacao automatica.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {qrSrc ? (
            <div className="rounded-lg border border-border p-4 flex justify-center bg-muted/20">
              <img src={qrSrc} alt="QR Code PIX" className="w-64 h-64 object-contain" />
            </div>
          ) : (
            <div className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
              QR Code indisponivel. Use o codigo PIX para pagar.
            </div>
          )}

          <div className="rounded-lg border border-border p-3 bg-muted/20">
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
              Codigo PIX
            </div>
            <p className="text-xs break-all">{pix?.qrCode ?? "Nao informado"}</p>
          </div>

          <div className="text-sm">
            <span className="text-muted-foreground mr-2">Status:</span>
            <span className={isApproved ? "text-success font-medium" : uiStatus === "error" ? "text-destructive font-medium" : "font-medium"}>
              {isWaiting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {statusText}
                </span>
              ) : statusText}
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="secondary" onClick={onCopyCode} disabled={!pix?.qrCode}>
            Copiar codigo PIX
          </Button>
          {pix?.ticketUrl ? (
            <Button type="button" variant="outline" onClick={onOpenTicket}>
              <ExternalLink className="h-4 w-4 mr-2" />
              Abrir comprovante
            </Button>
          ) : null}
          {(uiStatus === "error" || isTimeout) && onRegeneratePix ? (
            <Button type="button" variant="outline" onClick={onRegeneratePix}>
              Gerar novo PIX
            </Button>
          ) : null}
          {isWaiting && onCancelReceiving ? (
            <Button type="button" variant="destructive" onClick={onCancelReceiving}>
              Cancelar recebimento
            </Button>
          ) : null}
          {canClose ? (
            <Button type="button" variant="ghost" onClick={onClose}>
              Fechar
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
