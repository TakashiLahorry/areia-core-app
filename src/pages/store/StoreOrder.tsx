import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Check, CheckCircle2, Clock, Package, Truck, Home, Loader2, AlertCircle } from "lucide-react";
import { useTenant } from "@/contexts/TenantTheme";
import { Button } from "@/components/ui/button";
import { orderService } from "@/service";
import type { Order } from "@/types/order";
import { OrderStatus } from "@/types/order";
import { orderStatusLabel } from "@/lib/format";

const TIMELINE = [
  { status: OrderStatus.PENDING, label: "Aguardando confirmação", icon: Clock },
  { status: OrderStatus.CONFIRMED, label: "Confirmado", icon: Check },
  { status: OrderStatus.PREPARING, label: "Em preparo", icon: Package },
  { status: OrderStatus.DELIVERED, label: "Entregue", icon: Truck },
  { status: OrderStatus.FINALIZED, label: "Finalizado", icon: CheckCircle2 },
];

function timelineIndex(status: OrderStatus): number {
  const order = [
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PREPARING,
    OrderStatus.DELIVERED,
    OrderStatus.FINALIZED,
  ];
  const i = order.indexOf(status);
  return i >= 0 ? i : 0;
}

export default function StoreOrder() {
  const tenant = useTenant();
  const { code } = useParams<{ code: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!code) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    void (async () => {
      try {
        const res = await orderService.findOrderByCode(code);
        const data = res.data;
        if (!cancelled) {
          if (data?.id) setOrder(data);
          else setNotFound(true);
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (loading) {
    return (
      <div className="container py-24 flex flex-col items-center gap-3 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span>Carregando pedido…</span>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="container py-16 max-w-lg text-center">
        <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold tracking-tight">Pedido não encontrado</h1>
        <p className="mt-2 text-muted-foreground text-sm">
          Verifique o código ou entre em contato com a loja.
        </p>
        <Link to={`/loja/${tenant.slug}`} className="inline-block mt-6">
          <Button variant="outline" className="gap-2"><Home className="h-3.5 w-3.5" /> Voltar à loja</Button>
        </Link>
      </div>
    );
  }

  const status = order.status;
  const cancelled = status === OrderStatus.CANCELLED;
  const cur = cancelled ? -1 : timelineIndex(status);

  return (
    <div className="container py-12 max-w-2xl">
      <div className="text-center mb-10">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-success/15 text-success mx-auto">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">Pedido recebido!</h1>
        <p className="mt-2 text-muted-foreground">
          Seu pedido <span className="font-mono font-medium text-foreground">#{order.code}</span>
          {" "}— {orderStatusLabel[status] ?? status}
        </p>
      </div>

      {cancelled ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-sm">
          Este pedido foi cancelado.
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold mb-6">Acompanhamento</h3>
          <ol className="relative space-y-6">
            <span className="absolute left-[15px] top-2 bottom-2 w-px bg-border" aria-hidden />
            {TIMELINE.map((s, i) => {
              const done = i <= cur;
              const active = i === cur;
              return (
                <li key={s.status} className="relative flex items-start gap-4">
                  <div
                    className={`relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 shrink-0 transition-all ${
                      done ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border text-muted-foreground"
                    } ${active ? "ring-2 ring-ring ring-offset-2" : ""}`}
                  >
                    <s.icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="pt-1">
                    <div className={`text-sm font-medium ${done ? "" : "text-muted-foreground"}`}>{s.label}</div>
                    {active && (
                      <div className="text-xs text-muted-foreground mt-0.5">Status atual do pedido</div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2">
        <Link to={`/loja/${tenant.slug}/consultar-pedido`}>
          <Button variant="secondary" className="gap-2 w-full sm:w-auto">Consultar outro pedido</Button>
        </Link>
        <Link to={`/loja/${tenant.slug}`}>
          <Button variant="outline" className="gap-2 w-full sm:w-auto"><Home className="h-3.5 w-3.5" /> Voltar à loja</Button>
        </Link>
      </div>
    </div>
  );
}
