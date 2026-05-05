import { ArrowUpRight, ShoppingCart, Package, DollarSign, Users, TrendingUp } from "lucide-react";
import { formatBRL, formatRelative, orderStatusLabel, orderStatusTone } from "@/lib/format";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/contexts/StoreContext";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useMemo, useState } from "react";
import { customerService, orderService, productService } from "@/service";
import type { Order, OrderStatus } from "@/types/order";
import type { Product } from "@/types/product";
import type { Customer } from "@/types/customer";
import { Loader2 } from "lucide-react";

export default function AdminDashboard() {
  const { store } = useStore();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!store?.id) return;
    void (async () => {
      setIsLoading(true);
      try {
        const [ordersRes, productsRes, customersRes] = await Promise.all([
          orderService.findOrders(store.id),
          productService.findProducts(store.id),
          customerService.findCustomers(store.id),
        ]);
        if (cancelled) return;
        setOrders(ordersRes.data ?? []);
        setProducts(productsRes.data ?? []);
        setCustomers(customersRes.data ?? []);
      } catch {
        if (cancelled) return;
        setOrders([]);
        setProducts([]);
        setCustomers([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store?.id]);

  const now = new Date();
  const { revenue30d, orders30d, bars } = useMemo(() => {
    const revenue = orders
      .filter((o) => {
        const d = new Date(o.createdAt);
        return !Number.isNaN(d.getTime()) && now.getTime() - d.getTime() <= 30 * 24 * 60 * 60 * 1000;
      })
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const recentOrders = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return !Number.isNaN(d.getTime()) && now.getTime() - d.getTime() <= 30 * 24 * 60 * 60 * 1000;
    }).length;

    const dayBuckets = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(now.getDate() - (13 - i));
      return d;
    });

    const daily = dayBuckets.map((day) => {
      const start = day.getTime();
      const end = start + 24 * 60 * 60 * 1000;
      const value = orders.reduce((sum, o) => {
        const created = new Date(o.createdAt).getTime();
        if (Number.isNaN(created)) return sum;
        return created >= start && created < end ? sum + Number(o.total || 0) : sum;
      }, 0);
      return value;
    });

    return {
      revenue30d: revenue,
      orders30d: recentOrders,
      bars: daily,
    };
  }, [orders]);

  const stats = [
    { label: "Receita 30d", value: formatBRL(revenue30d), delta: `${orders30d} pedidos`, icon: DollarSign },
    { label: "Pedidos 30d", value: orders30d, delta: `${orders.length} total`, icon: ShoppingCart },
    { label: "Produtos ativos", value: products.filter((p) => p.active).length, delta: `${products.length} total`, icon: Package },
    { label: "Clientes", value: customers.length, delta: `${customers.filter((c) => c.isActive).length} ativos`, icon: Users },
  ];

  const statusList: OrderStatus[] = ["pending", "confirmed", "preparing", "delivered", "cancelled"];

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-10">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando dashboard...
      </div>
    );
  }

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
                  style={{ height: `${Math.max(6, (v / Math.max(...bars, 1)) * 100)}%` }}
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
            {statusList.map((st) => {
              const count = orders.filter((o) => o.status === st).length;
              const pct = orders.length ? (count / orders.length) * 100 : 0;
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
