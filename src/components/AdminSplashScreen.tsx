import { Loader2 } from "lucide-react";

export function AdminSplashScreen() {
  return (
    <div className="relative flex h-screen items-center justify-center overflow-hidden bg-background">
      <div className="absolute inset-0 bg-mesh opacity-40" />
      <div className="absolute inset-0 grid-pattern opacity-20" />

      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="relative">
          <div className="absolute inset-0 animate-ping rounded-3xl bg-primary/20" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-border bg-card shadow-2xl">
            <img
              src="/logo.png"
              alt="Logo da plataforma"
              className="h-12 w-12 object-contain"
            />
          </div>
        </div>

        <div className="text-center">
          <p className="font-display text-xl font-semibold tracking-tight">Areia</p>
          <p className="mt-1 text-sm text-muted-foreground">Carregando painel administrativo...</p>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Preparando ambiente
        </div>
      </div>
    </div>
  );
}
