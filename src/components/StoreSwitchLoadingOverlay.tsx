import { useEffect, useRef, useState } from "react";
import { Loader2, Store } from "lucide-react";

type Props = {
  active: boolean;
  storeName?: string | null;
  logoUrl?: string | null;
  /** Tempo mínimo visível (evita flash quando a troca é instantânea). */
  minDurationMs?: number;
};

export default function StoreSwitchLoadingOverlay({
  active,
  storeName,
  logoUrl,
  minDurationMs = 520,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState({ name: "", logo: "" as string | undefined });
  const shownAtRef = useRef(0);

  useEffect(() => {
    if (active) {
      shownAtRef.current = Date.now();
      setLabel({
        name: storeName?.trim() ?? "",
        logo: logoUrl ?? undefined,
      });
      setVisible(true);
      return;
    }

    if (!visible) return;

    const elapsed = Date.now() - shownAtRef.current;
    const remaining = Math.max(0, minDurationMs - elapsed);
    const timer = window.setTimeout(() => setVisible(false), remaining);
    return () => window.clearTimeout(timer);
  }, [active, visible, minDurationMs, storeName, logoUrl]);

  if (!visible) return null;

  const initial = label.name.charAt(0).toUpperCase() || "L";

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 store-switch-overlay animate-in-fade"
      aria-live="polite"
      aria-busy="true"
      role="dialog"
      aria-label="Trocando de loja"
    >
      <div className="absolute inset-0 bg-background/55 backdrop-blur-md" />

      <div className="relative w-full max-w-sm rounded-bento border border-border/70 bg-card/95 shadow-card backdrop-blur-xl overflow-hidden animate-in-up">
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-80" />

        <div className="px-8 pt-8 pb-7 flex flex-col items-center text-center">
          <div className="relative mb-5">
            <span className="absolute inset-0 rounded-2xl bg-primary/15 animate-ping opacity-40" />
            <div className="relative h-16 w-16 rounded-2xl border border-border/60 bg-secondary/80 flex items-center justify-center overflow-hidden shadow-sm">
              {label.logo ? (
                <img
                  src={label.logo}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xl font-semibold tracking-tight">{initial}</span>
              )}
            </div>
            <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border border-border/60 bg-card shadow-sm">
              <Store className="h-3.5 w-3.5 text-primary" />
            </span>
          </div>

          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium mb-1">
            Trocando de loja
          </p>
          <h2 className="text-lg font-semibold tracking-tight text-foreground mb-1">
            {label.name || "Carregando estabelecimento"}
          </h2>
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
            Preparando o painel…
          </p>

          <div className="mt-6 h-1 w-full rounded-full bg-muted/80 overflow-hidden">
            <div className="h-full w-2/5 rounded-full bg-primary store-switch-progress-bar" />
          </div>
        </div>
      </div>
    </div>
  );
}
