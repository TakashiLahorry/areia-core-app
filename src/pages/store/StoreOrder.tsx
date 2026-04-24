import { Link, useParams } from "react-router-dom";
import { Check, Clock, Package, Truck, Home } from "lucide-react";
import { useTenant } from "@/contexts/TenantTheme";
import { Button } from "@/components/ui/button";

const steps = [
  { key: "confirmed", label: "Confirmado", icon: Check },
  { key: "preparing", label: "Em preparo", icon: Clock },
  { key: "ready", label: "Pronto", icon: Package },
  { key: "delivered", label: "Entregue", icon: Truck },
];

export default function StoreOrder() {
  const tenant = useTenant();
  const { code } = useParams<{ code: string }>();
  const currentStep = 1; // mock — em preparo

  return (
    <div className="container py-12 max-w-2xl">
      <div className="text-center mb-10">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-success/15 text-success mx-auto">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">Pedido recebido!</h1>
        <p className="mt-2 text-muted-foreground">
          Seu pedido <span className="font-mono font-medium text-foreground">#{code}</span> foi enviado para a {tenant.name}.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="font-semibold mb-6">Acompanhamento</h3>
        <ol className="relative space-y-6">
          <span className="absolute left-[15px] top-2 bottom-2 w-px bg-border" aria-hidden />
          {steps.map((s, i) => {
            const done = i <= currentStep;
            const active = i === currentStep;
            return (
              <li key={s.key} className="relative flex items-start gap-4">
                <div className={`relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 shrink-0 transition-all ${done ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border text-muted-foreground"} ${active ? "ring-glow" : ""}`}>
                  <s.icon className="h-3.5 w-3.5" />
                </div>
                <div className="pt-1">
                  <div className={`text-sm font-medium ${done ? "" : "text-muted-foreground"}`}>{s.label}</div>
                  {active && <div className="text-xs text-muted-foreground mt-0.5">Status atualizado em tempo real</div>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-6 flex justify-center gap-2">
        <Link to={`/loja/${tenant.slug}`}>
          <Button variant="outline" className="gap-2"><Home className="h-3.5 w-3.5" /> Voltar à loja</Button>
        </Link>
      </div>
    </div>
  );
}
