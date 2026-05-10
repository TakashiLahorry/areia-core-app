import { Loader2 } from "lucide-react";

export function AdminSplashScreen() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-secondary/30">
      <div className="absolute inset-0 bg-surface" />
      <div className="absolute inset-0 bg-mesh opacity-50" />

      <div className="relative z-10 mx-4 w-full max-w-md rounded-bento border border-border/60 bg-card/90 p-8 shadow-card backdrop-blur-md">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-[1.25rem] bg-primary/15" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-bento border border-border bg-background shadow-sm">
              <img
                src="/logo.png"
                alt="Logo da plataforma"
                className="h-11 w-11 object-contain"
              />
            </div>
          </div>

          <div className="text-center space-y-1">
            <p className="font-sans text-lg font-semibold tracking-tight text-foreground">
              Areia
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Carregando painel administrativo e sua loja...
            </p>
          </div>

          <div className="flex w-full items-center justify-center gap-2 rounded-full border border-border/70 bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-primary" />
            <span>Preparando ambiente</span>
          </div>
        </div>
      </div>
    </div>
  );
}
