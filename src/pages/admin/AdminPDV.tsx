import { useState } from "react";
import { CURRENT_TENANT_ID, getProductsByTenant } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Minus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Line { productId: string; name: string; price: number; qty: number; }

export default function AdminPDV() {
  const products = getProductsByTenant(CURRENT_TENANT_ID).filter((p) => p.active);
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);

  const visible = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 12);
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  const add = (p: typeof products[number]) =>
    setLines((prev) => {
      const i = prev.findIndex((l) => l.productId === p.id);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [...prev, { productId: p.id, name: p.name, price: p.price, qty: 1 }];
    });

  const setQty = (id: string, qty: number) =>
    setLines((prev) => prev.map((l) => (l.productId === id ? { ...l, qty: Math.max(1, qty) } : l)));
  const remove = (id: string) => setLines((prev) => prev.filter((l) => l.productId !== id));

  const finalize = () => {
    if (!lines.length) return;
    toast.success(`Pedido criado · ${formatBRL(total)}`);
    setLines([]);
  };

  return (
    <div className="grid lg:grid-cols-[1fr,380px] gap-5 max-w-[1400px]">
      {/* Catálogo rápido */}
      <div>
        <div className="mb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">PDV · Balcão</h2>
          <p className="text-sm text-muted-foreground">Crie pedidos manualmente em segundos.</p>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Bipar código ou buscar produto" className="pl-9 h-11 text-base" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((p) => (
            <button key={p.id} onClick={() => add(p)} className="group rounded-xl border border-border bg-card p-3 text-left hover-lift">
              <div className="aspect-square rounded-md bg-muted overflow-hidden mb-2.5">
                <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              </div>
              <div className="text-sm font-medium line-clamp-1">{p.name}</div>
              <div className="text-xs text-muted-foreground tabular-nums">{formatBRL(p.price)}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Carrinho lateral */}
      <aside className="rounded-xl border border-border bg-card flex flex-col h-fit lg:sticky lg:top-20">
        <div className="p-4 border-b border-border">
          <div className="text-sm font-semibold">Pedido em aberto</div>
          <div className="text-xs text-muted-foreground">{lines.length} itens</div>
        </div>
        <div className="flex-1 max-h-[420px] overflow-y-auto divide-y divide-border">
          {lines.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Selecione produtos para iniciar.</div>
          ) : (
            lines.map((l) => (
              <div key={l.productId} className="p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{l.name}</div>
                  <div className="text-xs text-muted-foreground tabular-nums">{formatBRL(l.price)}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setQty(l.productId, l.qty - 1)}>
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-7 text-center text-sm tabular-nums">{l.qty}</span>
                  <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setQty(l.productId, l.qty + 1)}>
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => remove(l.productId)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))
          )}
        </div>
        <div className="p-4 border-t border-border space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="tabular-nums">{formatBRL(total)}</span>
          </div>
          <div className="flex items-center justify-between text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatBRL(total)}</span>
          </div>
          <Button className="w-full h-11" onClick={finalize} disabled={!lines.length}>
            Finalizar pedido
          </Button>
        </div>
      </aside>
    </div>
  );
}
