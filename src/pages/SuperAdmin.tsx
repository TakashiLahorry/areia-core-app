import { Link } from "react-router-dom";
import { tenants } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, TrendingUp, Users, DollarSign, ExternalLink, ArrowLeft } from "lucide-react";

export default function SuperAdmin() {
  const totalRevenue = tenants.reduce((s, t) => s + t.stats.revenue30d, 0);
  const totalOrders = tenants.reduce((s, t) => s + t.stats.orders30d, 0);
  const totalProducts = tenants.reduce((s, t) => s + t.stats.products, 0);

  const stats = [
    { label: "Tenants ativos", value: tenants.length, icon: Building2 },
    { label: "Receita agregada (30d)", value: formatBRL(totalRevenue), icon: DollarSign },
    { label: "Pedidos (30d)", value: totalOrders, icon: TrendingUp },
    { label: "Produtos no índice", value: totalProducts, icon: Users },
  ];

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="h-16 border-b border-border bg-card px-6 flex items-center gap-4">
        <Logo />
        <Badge variant="outline" className="ml-1 text-[10px] uppercase tracking-wider">Super Admin</Badge>
        <Link to="/" className="ml-auto text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Site
        </Link>
      </header>

      <main className="container py-8 space-y-6 max-w-[1400px]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Plataforma</h1>
          <p className="text-sm text-muted-foreground">Visão consolidada de todos os tenants.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">{s.label}</span>
                <s.icon className="h-4 w-4" />
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">{s.value}</div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Tenants</h3>
              <p className="text-xs text-muted-foreground">Todos os estabelecimentos da plataforma.</p>
            </div>
            <Button size="sm" variant="outline">+ Convidar lojista</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border bg-muted/30">
                  <th className="font-medium px-5 py-2.5">Loja</th>
                  <th className="font-medium px-3 py-2.5">Plano</th>
                  <th className="font-medium px-3 py-2.5">Status</th>
                  <th className="font-medium px-3 py-2.5">Pedidos 30d</th>
                  <th className="font-medium px-3 py-2.5 text-right">Receita 30d</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-md bg-secondary text-base">{t.logo}</div>
                        <div>
                          <div className="font-medium">{t.name}</div>
                          <div className="text-xs text-muted-foreground font-mono">/loja/{t.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant="outline" className="capitalize">{t.plan}</Badge>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center gap-1.5 text-xs ${t.status === "open" ? "text-success" : "text-muted-foreground"}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${t.status === "open" ? "bg-success" : "bg-muted-foreground"}`} />
                        {t.status === "open" ? "Aberto" : "Fechado"}
                      </span>
                    </td>
                    <td className="px-3 py-3 tabular-nums">{t.stats.orders30d}</td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">{formatBRL(t.stats.revenue30d)}</td>
                    <td className="px-3 py-3">
                      <Link to={`/loja/${t.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                        Visitar <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
