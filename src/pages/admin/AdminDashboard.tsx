import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  ShoppingCart,
  Package,
  DollarSign,
  Users,
  TrendingUp,
  Wallet,
  Loader2,
} from "lucide-react";
import { orderDiscountAmountBrl, paymentDiscountAmountBrl } from "@/lib/order-discount";
import { formatBRL, formatRelative, orderStatusLabel, orderStatusTone } from "@/lib/format";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useStore } from "@/contexts/StoreContext";
import { useAuth } from "@/contexts/AuthContext";
import { useLicense } from "@/contexts/LicenseContext";
import { useEffect, useMemo, useState } from "react";
import { accountsReceivableInfoService, customerService, orderService, paymentService, productService } from "@/service";
import { OrderStatus, type Order } from "@/types/order";
import type { Product } from "@/types/product";
import type { Customer } from "@/types/customer";
import type { AccountsReceivableInfo } from "@/types/accounts-receivable-info";
import type { Payment } from "@/types/payment";

type PeriodPreset = "7d" | "15d" | "30d" | "90d" | "custom";

const PRESET_DAYS: Record<Exclude<PeriodPreset, "custom">, number> = {
  "7d": 7,
  "15d": 15,
  "30d": 30,
  "90d": 90,
};

type DashboardStat = {
  label: string;
  value: string | number;
  delta: string;
  icon: LucideIcon;
  extras?: { label: string; value: string }[];
};

export default function AdminDashboard() {
  const { store } = useStore();
  const { user } = useAuth();
  const { hasFeature } = useLicense();
  const financialEnabled = hasFeature("financial");
  const [isLoading, setIsLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [receivableInstallments, setReceivableInstallments] = useState<AccountsReceivableInfo[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("30d");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!store?.id) return;
    void (async () => {
      setIsLoading(true);
      const emptyReceivables: AccountsReceivableInfo[] = [];
      const settled = await Promise.allSettled([
        orderService.findOrders(store.id),
        productService.findProducts(store.id),
        customerService.findCustomers(store.id),
        financialEnabled
          ? accountsReceivableInfoService.findAccountsReceivableInfos(store.id)
          : Promise.resolve({ data: emptyReceivables }),
        paymentService.findPayments(store.id),
      ]);
      if (cancelled) return;

      const ordersResult = settled[0];
      setOrders(
        ordersResult.status === "fulfilled" ? ordersResult.value.data ?? [] : [],
      );
      const productsResult = settled[1];
      setProducts(
        productsResult.status === "fulfilled" ? productsResult.value.data ?? [] : [],
      );
      const customersResult = settled[2];
      setCustomers(
        customersResult.status === "fulfilled" ? customersResult.value.data ?? [] : [],
      );
      const receivablesResult = settled[3];
      setReceivableInstallments(
        receivablesResult.status === "fulfilled"
          ? receivablesResult.value.data ?? []
          : [],
      );
      const paymentsResult = settled[4];
      setPayments(paymentsResult.status === "fulfilled" ? paymentsResult.value.data ?? [] : []);
      setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [store?.id, financialEnabled, user?.id]);

  const now = new Date();
  const periodRange = useMemo(() => {
    if (periodPreset === "custom") {
      const start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : null;
      const end = customEndDate ? new Date(`${customEndDate}T23:59:59.999`) : null;
      return { start, end };
    }

    const days = PRESET_DAYS[periodPreset];
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    return { start, end: now };
  }, [periodPreset, customStartDate, customEndDate, now]);

  const inRange = (value: Date | string | null | undefined) => {
    if (!value) return false;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    if (periodRange.start && date < periodRange.start) return false;
    if (periodRange.end && date > periodRange.end) return false;
    return true;
  };
  const {
    salesReceived30d,
    receivablesCreated30d,
    receivablesOverdueTotal,
    receivablesReceived30d,
    paymentsReceivedTotal,
    paymentsReceivedCount,
    orders30d,
    ordersDiscountTotal,
    paymentsChangeTotal,
    paymentsDiscountTotal,
    bars,
  } = useMemo(() => {
    const ordersInPeriod = orders.filter((o) => inRange(o.createdAt));
    const salesRevenue = ordersInPeriod.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const ordersDiscountTotalInner = ordersInPeriod.reduce(
      (sum, o) =>
        sum +
        orderDiscountAmountBrl(
          Number(o.subtotal ?? 0),
          o.discountType,
          Number(o.discount ?? 0),
        ),
      0,
    );
    const receivablesCreated = receivableInstallments
      .filter((i) => inRange(i.createdAt))
      .reduce((sum, i) => sum + Number(i.totalAmount ?? i.amount ?? 0), 0);

    const receivablesOverdue = receivableInstallments
      .filter((i) => i.status === "overdue")
      .reduce((sum, i) => sum + Number(i.totalAmount ?? i.amount ?? 0), 0);

    const receivablesReceived = receivableInstallments
      .filter((i) => {
        if (i.status !== "paid") return false;
        return inRange(i.paymentDate);
      })
      .reduce((sum, i) => sum + Number(i.totalAmount ?? i.amount ?? 0), 0);

    const paymentsInPeriod = payments.filter((p) => inRange(p.createdAt));
    const paymentsReceived = paymentsInPeriod.reduce((sum, p) => sum + Number(p.totalPaid ?? 0), 0);
    const paymentsChangeTotalInner = paymentsInPeriod.reduce(
      (sum, p) => sum + Number(p.change ?? 0),
      0,
    );
    const paymentsDiscountTotalInner = paymentsInPeriod.reduce(
      (sum, p) => sum + paymentDiscountAmountBrl(p),
      0,
    );

    const recentOrders = ordersInPeriod.length;

    const dayBuckets = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(now.getDate() - (13 - i));
      return d;
    });

    const daily = dayBuckets.map((day) => {
      const start = day.getTime();
      const end = start + 24 * 60 * 60 * 1000;
      const salesDay = orders.reduce((sum, o) => {
        const created = new Date(o.createdAt).getTime();
        if (Number.isNaN(created)) return sum;
        return created >= start && created < end ? sum + Number(o.total || 0) : sum;
      }, 0);

      if (!financialEnabled) {
        return salesDay;
      }

      const receivablesDay = receivableInstallments.reduce((sum, i) => {
        if (i.status !== "paid" || !i.paymentDate) return sum;
        const paidAt = new Date(i.paymentDate).getTime();
        if (Number.isNaN(paidAt)) return sum;
        return paidAt >= start && paidAt < end ? sum + Number(i.totalAmount ?? i.amount ?? 0) : sum;
      }, 0);

      return salesDay + receivablesDay;
    });

    return {
      salesReceived30d: salesRevenue,
      receivablesCreated30d: receivablesCreated,
      receivablesOverdueTotal: receivablesOverdue,
      receivablesReceived30d: receivablesReceived,
      paymentsReceivedTotal: paymentsReceived,
      paymentsReceivedCount: paymentsInPeriod.length,
      orders30d: recentOrders,
      ordersDiscountTotal: ordersDiscountTotalInner,
      paymentsChangeTotal: paymentsChangeTotalInner,
      paymentsDiscountTotal: paymentsDiscountTotalInner,
      bars: daily,
    };
  }, [orders, receivableInstallments, payments, financialEnabled, periodRange.start, periodRange.end]);

  const periodLabel = useMemo(() => {
    if (periodPreset === "custom") return "período personalizado";
    return `últimos ${PRESET_DAYS[periodPreset]} dias`;
  }, [periodPreset]);

  const stats: DashboardStat[] = [
    {
      label: `Vendas (${periodLabel})`,
      value: formatBRL(salesReceived30d),
      delta: `${orders30d} pedidos`,
      icon: DollarSign,
      extras: [{ label: "Descontos nos pedidos", value: formatBRL(ordersDiscountTotal) }],
    },
    {
      label: `Recebimentos (${periodLabel})`,
      value: formatBRL(paymentsReceivedTotal),
      delta: `${paymentsReceivedCount} pagamento(s) registrado(s)`,
      icon: Wallet,
      extras: [
        { label: "Troco (total)", value: formatBRL(paymentsChangeTotal) },
        { label: "Descontos nos recebimentos", value: formatBRL(paymentsDiscountTotal) },
      ],
    },
    { label: `Pedidos (${periodLabel})`, value: orders30d, delta: `${orders.length} total`, icon: ShoppingCart },
    ...(financialEnabled
      ? [
        {
          label: `Contas a receber (${periodLabel})`,
          value: formatBRL(receivablesCreated30d),
          delta: "Parcelas geradas",
          icon: TrendingUp,
        },
        {
          label: `Recebido no financeiro (${periodLabel})`,
          value: formatBRL(receivablesReceived30d),
          delta: "Parcelas recebidas",
          icon: DollarSign,
        },
        {
          label: "Vencidos (financeiro)",
          value: formatBRL(receivablesOverdueTotal),
          delta: "Em atraso",
          icon: TrendingUp,
        },
      ]
      : []),
    { label: "Produtos ativos", value: products.filter((p) => p.active).length, delta: `${products.length} total`, icon: Package },
    { label: "Clientes", value: customers.length, delta: `${customers.filter((c) => c.isActive).length} ativos`, icon: Users },
  ];

  const statusList: OrderStatus[] = [
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PREPARING,
    OrderStatus.DELIVERED,
    OrderStatus.FINALIZED,
    OrderStatus.CANCELLED,
  ];

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-10">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/5 px-3 py-1 text-xs font-medium text-coral">
            <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
            Resumo ao vivo
          </span>
          <h2 className="mt-3 ui-heading-strong text-3xl md:text-4xl tracking-tight text-balance text-foreground">
            Bom dia, {user?.name} 👋
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">Aqui está o resumo da {store?.name} em {periodLabel}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={periodPreset}
            onChange={(event) => setPeriodPreset(event.target.value as PeriodPreset)}
            className="h-10 rounded-full border border-border/80 bg-background px-4 text-sm shadow-sm"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="15d">Últimos 15 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="custom">Período manual</option>
          </select>
          {periodPreset === "custom" && (
            <>
              <Input
                type="date"
                value={customStartDate}
                onChange={(event) => setCustomStartDate(event.target.value)}
                className="h-10 w-[150px] rounded-full border-border/80"
              />
              <Input
                type="date"
                value={customEndDate}
                onChange={(event) => setCustomEndDate(event.target.value)}
                className="h-10 w-[150px] rounded-full border-border/80"
              />
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {stats.map((s, index) => (
          <div
            key={s.label}
            className={`rounded-bento border bg-card p-5 shadow-card transition-colors hover:border-foreground/15 ${index === 0 ? "border-coral/25 bg-gradient-to-br from-card to-coral/[0.04]" : "border-border/60"
              }`}
          >
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">{s.label}</span>
              <s.icon className="h-4 w-4" />
            </div>
            <div className="mt-3 text-2xl font-bold tracking-tight">{s.value}</div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs text-success">
              <TrendingUp className="h-3 w-3" /> {s.delta}
            </div>
            {s.extras && s.extras.length > 0 ? (
              <div className="mt-3 space-y-1.5 border-t border-border/50 pt-3 text-xs">
                {s.extras.map((row) => (
                  <div key={row.label} className="flex justify-between gap-3 text-muted-foreground">
                    <span>{row.label}</span>
                    <span className="shrink-0 font-medium tabular-nums text-foreground">{row.value}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Chart */}
        <div className="lg:col-span-2 rounded-bento border border-border/60 bg-card p-5 md:p-6 shadow-card">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-sans text-xl font-semibold tracking-tight">Entradas nos últimos 14 dias</h3>
              <p className="text-xs text-muted-foreground mt-1">
                {financialEnabled ? "Vendas + recebimentos do financeiro" : "Pedidos online + PDV"}
              </p>
            </div>
            <Badge variant="outline" className="rounded-full text-xs border-border/70 shrink-0">14 dias</Badge>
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
        <div className="rounded-bento border border-border/60 bg-card p-5 md:p-6 shadow-card">
          <h3 className="font-sans text-xl font-semibold tracking-tight">Status atual</h3>
          <p className="text-xs text-muted-foreground mt-1">Distribuição dos pedidos</p>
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
      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <div className="p-5 md:px-6 flex items-center justify-between border-b border-border/60">
          <div>
            <h3 className="font-sans text-xl font-semibold tracking-tight">Pedidos recentes</h3>
            <p className="text-xs text-muted-foreground mt-1">Atualizados em tempo real</p>
          </div>
          <Link to="/admin/pedidos" className="text-xs inline-flex items-center gap-1 rounded-full border border-transparent px-2 py-1 text-muted-foreground hover:text-foreground hover:border-border/60 transition-colors">
            Ver todos <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="divide-y divide-border/60">
          {orders.slice(0, 6).map((o) => (
            <div key={o.id} className="p-4 px-5 md:px-6 flex items-center gap-4 hover:bg-muted/35 transition-colors">
              <div className="font-mono text-xs text-muted-foreground w-14">{o.code}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{o.customer.name}</div>
                <div className="text-xs text-muted-foreground truncate">{o.items[0]?.product?.name ?? "—"} · {formatRelative(String(o.createdAt))}</div>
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
