import { useEvolution } from "@/hooks/use-evolution";
import { useStore } from "@/contexts/StoreContext";
import { useLicense } from "@/contexts/LicenseContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loader2, RefreshCw, Trash2, Plug, QrCode } from "lucide-react";

const statusTone: Record<string, string> = {
  open: "bg-success/15 text-success border-success/30",
  connecting: "bg-warning/15 text-warning border-warning/30",
  close: "bg-destructive/10 text-destructive border-destructive/30",
};

const statusLabel: Record<string, string> = {
  open: "Conectado",
  connecting: "Conectando",
  close: "Desconectado",
};

export default function WhatsAppSection() {
  const { store } = useStore();
  const { hasFeature } = useLicense();
  const ev = useEvolution();
  const hasWhats = !!store?.whatsAppNumber;
  const whatsappEnabled = hasFeature("whatsapp");
  const tone =
    (ev.status && statusTone[ev.status]) ?? "bg-muted text-muted-foreground border-border";
  const label = (ev.status && statusLabel[ev.status]) ?? ev.status ?? "Não conectado";

  return (
    <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <Plug className="h-4 w-4" /> Integração WhatsApp
          </h3>
          <p className="text-sm text-muted-foreground">
            Conecte o WhatsApp da loja para enviar confirmações de pedidos e comprovantes
            diretamente para os clientes.
          </p>
        </div>
        <Badge variant="outline" className={tone}>
          {label}
        </Badge>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-xs text-muted-foreground">Instância</div>
          <div className="font-mono">{ev.instanceName ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">ID</div>
          <div className="font-mono break-all">{ev.instanceId ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Número da loja</div>
          <div>{store?.whatsAppNumber || "— (preencha em Geral)"}</div>
        </div>
      </div>

      {!hasWhats && (
        <div className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
          Preencha o número de WhatsApp da loja na aba <strong>Geral</strong> antes de conectar.
        </div>
      )}
      {!whatsappEnabled && (
        <div className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
          O seu plano atual não inclui integração com WhatsApp. Faça upgrade para usar este recurso.
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {!ev.isConfigured ? (
          <Button
            onClick={() => void ev.createInstance()}
            disabled={!hasWhats || ev.isCreating || !whatsappEnabled}
          >
            {ev.isCreating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Criando…
              </>
            ) : (
              <>
                <QrCode className="h-3.5 w-3.5 mr-1.5" /> Conectar WhatsApp
              </>
            )}
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              onClick={() => void ev.checkConnectionStatus()}
              disabled={ev.isCheckingStatus || !whatsappEnabled}
            >
              {ev.isCheckingStatus ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Atualizando…
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Atualizar status
                </>
              )}
            </Button>
            <Button
              onClick={() => void ev.reconnect()}
              disabled={ev.isConnecting || !whatsappEnabled}
            >
              {ev.isConnecting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Gerando QR…
                </>
              ) : (
                <>
                  <QrCode className="h-3.5 w-3.5 mr-1.5" /> Reconectar (QR)
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => void ev.restart()}
              disabled={ev.isRestarting || !whatsappEnabled}
            >
              {ev.isRestarting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Reiniciando…
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Reiniciar
                </>
              )}
            </Button>
            <Button
              variant="outline"
              className="text-destructive"
              onClick={() => void ev.removeInstance()}
              disabled={ev.isDeleting || !whatsappEnabled}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Remover instância
            </Button>
          </>
        )}
      </div>

      <Dialog open={ev.qrOpen} onOpenChange={ev.setQrOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Conectar WhatsApp</DialogTitle>
            <DialogDescription>
              Abra o WhatsApp no celular, vá em <strong>Aparelhos conectados</strong> e escaneie o QR code abaixo.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3">
            {ev.qrCode?.base64 ? (
              <img
                src={ev.qrCode.base64}
                alt="QR Code WhatsApp"
                className="h-64 w-64 rounded-md border border-border"
              />
            ) : (
              <div className="h-64 w-64 grid place-items-center rounded-md border border-border bg-muted text-xs text-muted-foreground">
                Aguardando QR code…
              </div>
            )}
            {ev.qrCode?.pairingCode && (
              <div className="text-xs text-muted-foreground">
                Código de pareamento: <span className="font-mono">{ev.qrCode.pairingCode}</span>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
