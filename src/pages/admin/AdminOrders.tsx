import { useState } from "react";
import { CURRENT_TENANT_ID, getOrdersByTenant } from "@/data/mock";
import { formatBRL, formatRelative, orderStatusLabel, orderStatusTone } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Download, Store, ScanLine } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";

export default function AdminOrders() {
  const orders = getOrdersByTenant(CURRENT_TENANT_ID);
  const [tab, setTab] = useState<"all" | "active" | "done">("all");
  const [q, setQ] = useState("");

  const filtered = orders
    .filter((o) => {
      if (tab === "active") return ["pending", "confirmed", "preparing", "ready"].includes(o.status);
      if (tab === "done") return ["delivered", "cancelled"].includes(o.status);
      return true;
    })
    .filter((o) => o.customer.name.toLowerCase().includes(q.toLowerCase()) || o.code.includes(q));

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Pedidos</h2>
          <p className="text-sm text-muted-foreground">Atualização em tempo real.</p>
        </div>
        <Button variant="outline" className="gap-1.5"><Download className="h-4 w-4" /> Exportar</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([["all", "Todos"], ["active", "Em andamento"], ["done", "Finalizados"]] as const).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${tab === k ? "bg-foreground text-background border-foreground" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}
          >
            {l}
          </button>
        ))}
        <div className="relative ml-auto flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar #1042 ou cliente" className="pl-8 h-9" />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
        {filtered.map((o) => (
          <Sheet key={o.id}>
            <SheetTrigger asChild>
              <button className="w-full text-left p-4 px-5 flex items-center gap-4 hover:bg-muted/40 transition-colors">
                <div className="font-mono text-xs text-muted-foreground w-14">{o.code}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate flex items-center gap-2">
                    {o.customer.name}
                    {o.channel === "pdv" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"><ScanLine className="h-3 w-3" /> PDV</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"><Store className="h-3 w-3" /> Online</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">{o.items[0].name} × {o.items[0].quantity} · {formatRelative(o.createdAt)}</div>
                </div>
                <Badge variant="outline" className={`text-[10px] uppercase tracking-wider ${orderStatusTone[o.status]}`}>
                  {orderStatusLabel[o.status]}
                </Badge>
                <div className="text-sm font-semibold tabular-nums w-24 text-right">{formatBRL(o.total)}</div>
              </button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-md flex flex-col">
              <SheetHeader>
                <SheetTitle>Pedido {o.code}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-5 flex-1 overflow-y-auto">
                <div className="rounded-lg border border-border p-3 text-sm">
                  <div className="font-medium">{o.customer.name}</div>
                  <div className="text-muted-foreground">{o.customer.phone}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Itens</div>
                  <ul className="space-y-2">
                    {o.items.map((it, i) => (
                      <li key={i} className="flex items-center justify-between text-sm">
                        <span>{it.name} × {it.quantity}</span>
                        <span className="tabular-nums">{formatBRL(it.unitPrice * it.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 pt-3 border-t border-border flex justify-between font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums">{formatBRL(o.total)}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Atualizar status</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(orderStatusLabel) as Array<keyof typeof orderStatusLabel>).map((s) => (
                      <Button key={s} variant={o.status === s ? "default" : "outline"} size="sm" className="justify-start">
                        {orderStatusLabel[s]}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        ))}
        {filtered.length === 0 && (
          <div className="p-12 text-center text-sm text-muted-foreground">Nenhum pedido encontrado.</div>
        )}
      </div>
    </div>
  );
}
