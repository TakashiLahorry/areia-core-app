import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import type { ReplicationPhase } from "@/types/store-replication";
import { REPLICATION_PHASE_LABELS } from "@/types/store-replication";

export type ReplicationDialogState =
  | { status: "idle" }
  | {
      status: "running";
      progress: number;
      currentPhase: ReplicationPhase;
      message: string;
    }
  | {
      status: "success";
      progress: number;
      message: string;
      summary: string;
      warnings?: string[];
    }
  | {
      status: "error";
      progress: number;
      message: string;
      detail?: string;
    };

type Props = {
  open: boolean;
  state: ReplicationDialogState;
  onClose: () => void;
};

export function ReplicationProgressDialog({ open, state, onClose }: Props) {
  const running = state.status === "running";
  const canClose = !running;

  const progressValue =
    state.status === "idle" ? 0 : Math.min(100, Math.max(0, state.progress));

  const phaseLabel =
    state.status === "running"
      ? REPLICATION_PHASE_LABELS[state.currentPhase]
      : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && canClose) onClose();
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => running && e.preventDefault()}
        onEscapeKeyDown={(e) => running && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Replicação de dados</DialogTitle>
          <DialogDescription>
            {running
              ? "Aguarde enquanto os dados são copiados para a loja de destino."
              : state.status === "success"
                ? "Processo concluído."
                : state.status === "error"
                  ? "Não foi possível concluir a replicação."
                  : "Preparando..."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <Progress value={progressValue} />
          <p className="text-sm text-muted-foreground min-h-[2.5rem]">
            {state.status === "idle" ? "Iniciando..." : state.message}
            {phaseLabel ? (
              <span className="block font-medium text-foreground mt-1">
                Etapa: {phaseLabel}
              </span>
            ) : null}
          </p>

          {state.status === "success" ? (
            <div className="space-y-2">
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{state.summary}</span>
              </div>
              {state.warnings && state.warnings.length > 0 ? (
                <ul className="text-xs text-muted-foreground max-h-32 overflow-y-auto space-y-1 rounded-md border p-2">
                  {state.warnings.slice(0, 8).map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                  {state.warnings.length > 8 ? (
                    <li>… e mais {state.warnings.length - 8} aviso(s).</li>
                  ) : null}
                </ul>
              ) : null}
            </div>
          ) : null}

          {state.status === "error" ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">
              <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <span>{state.detail ?? state.message}</span>
            </div>
          ) : null}

          {running ? (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Não feche esta janela.
            </div>
          ) : (
            <Button type="button" className="w-full" onClick={onClose}>
              Fechar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
