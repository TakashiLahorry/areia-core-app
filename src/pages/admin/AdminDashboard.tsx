import { ArrowUpRight, ShoppingCart, Package, DollarSign, Users, TrendingUp } from "lucide-react";
import { tenants, CURRENT_TENANT_ID, getOrdersByTenant, getProductsByTenant } from "@/data/mock";
import { formatBRL, formatRelative, orderStatusLabel, orderStatusTone } from "@/lib/format";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/contexts/StoreContext";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminDashboard() {
  const { store } = useStore();
  const { user } = useAuth();
  
  // TODO: Substituir dados mock por chamadas à API quando disponível
  const tenant = tenants.find((t) => t.id === CURRENT_TENANT_ID)!;
  const orders = getOrdersByTenant(tenant.id);
  const products = getProductsByTenant(tenant.id);

  const stats = [
    { label: "Receita 30d", value: formatBRL(tenant.stats.revenue30d), delta: "+12,4%", icon: DollarSign },
    { label: "Pedidos 30d", value: tenant.stats.orders30d, delta: "+8,1%", icon: ShoppingCart },
    { label: "Produtos ativos", value: products.filter((p) => p.active).length, delta: `${products.length} total`, icon: Package },
    { label: "Clientes únicos", value: 184, delta: "+22 esta semana", icon: Users },
  ];

  // mini chart bars (mock)
  const bars = [12, 18, 14, 22, 28, 24, 30, 26, 34, 32, 38, 42, 36, 44];

  return (
    <div className="space-y-6 max-w-[1400px]">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Bom dia, {user?.name} 👋</h2>
        <p className="text-sm text-muted-foreground">Aqui está o resumo da {store?.name} hoje.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-5 hover-lift">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">{s.label}</span>
              <s.icon className="h-4 w-4" />
            </div>
            <div className="mt-3 text-2xl font-bold tracking-tight">{s.value}</div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs text-success">
              <TrendingUp className="h-3 w-3" /> {s.delta}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Chart */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold">Receita nos últimos 14 dias</h3>
              <p className="text-xs text-muted-foreground">Pedidos online + PDV</p>
            </div>
            <Badge variant="outline" className="text-xs">14 dias</Badge>
          </div>
          <div className="mt-6 flex items-end gap-1.5 h-44">
            {bars.map((v, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className="w-full rounded-t bg-foreground/85 hover:bg-foreground transition-all"
                  style={{ height: `${(v / Math.max(...bars)) * 100}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>14 dias</span>
            <span>hoje</span>
          </div>
        </div>

        {/* Status pedidos */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold">Status atual</h3>
          <p className="text-xs text-muted-foreground">Distribuição dos pedidos</p>
          <ul className="mt-5 space-y-3">
            {(["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"] as const).map((st) => {
              const count = orders.filter((o) => o.status === st).length;
              const pct = (count / orders.length) * 100;
              return (
                <li key={st} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{orderStatusLabel[st]}</span>
                    <span className="text-muted-foreground">{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-foreground/80 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Pedidos recentes */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-border">
          <div>
            <h3 className="font-semibold">Pedidos recentes</h3>
            <p className="text-xs text-muted-foreground">Atualizados em tempo real</p>
          </div>
          <Link to="/admin/pedidos" className="text-xs inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            Ver todos <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="divide-y divide-border">
          {orders.slice(0, 6).map((o) => (
            <div key={o.id} className="p-4 px-5 flex items-center gap-4 hover:bg-muted/40 transition-colors">
              <div className="font-mono text-xs text-muted-foreground w-14">{o.code}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{o.customer.name}</div>
                <div className="text-xs text-muted-foreground truncate">{o.items[0].name} · {formatRelative(o.createdAt)}</div>
              </div>
              <Badge variant="outline" className={`text-[10px] uppercase tracking-wider ${orderStatusTone[o.status]}`}>
                {orderStatusLabel[o.status]}
              </Badge>
              <div className="text-sm font-semibold tabular-nums w-24 text-right">{formatBRL(o.total)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
