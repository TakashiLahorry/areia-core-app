import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useTenant } from "@/contexts/TenantTheme";
import { useCart } from "@/contexts/Cart";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

export default function StoreCheckout() {
  const tenant = useTenant();
  const navigate = useNavigate();
  const { items, total, clear } = useCart();
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <div className="container py-20 text-center text-muted-foreground">
        Carrinho vazio.
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight mb-6">Checkout</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitting(true);
          const code = String(1000 + Math.floor(Math.random() * 9000));
          setTimeout(() => {
            clear();
            navigate(`/loja/${tenant.slug}/pedido/${code}`);
          }, 700);
        }}
        className="grid lg:grid-cols-[1fr,360px] gap-6"
      >
        <div className="space-y-5">
          <section className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="font-semibold">Contato</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Nome completo</Label><Input required /></div>
              <div className="space-y-1.5"><Label>WhatsApp</Label><Input required placeholder="(11) 9 9999-0000" /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>E-mail</Label><Input type="email" required /></div>
            </div>
          </section>
          <section className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="font-semibold">Entrega</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5 sm:col-span-2"><Label>Endereço</Label><Input required /></div>
              <div className="space-y-1.5"><Label>Número</Label><Input required /></div>
              <div className="space-y-1.5"><Label>Bairro</Label><Input required /></div>
              <div className="space-y-1.5"><Label>Cidade</Label><Input required /></div>
              <div className="space-y-1.5"><Label>CEP</Label><Input required /></div>
            </div>
          </section>
          <section className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="font-semibold">Pagamento</h3>
            <div className="grid sm:grid-cols-3 gap-2">
              {["Pix", "Cartão", "Na entrega"].map((m, i) => (
                <label key={m} className="flex items-center gap-2 rounded-md border border-border bg-background p-3 cursor-pointer hover:border-foreground/40 has-[:checked]:border-foreground has-[:checked]:bg-secondary/50">
                  <input type="radio" name="pay" defaultChecked={i === 0} className="accent-foreground" />
                  <span className="text-sm font-medium">{m}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="rounded-xl border border-border bg-card p-5 space-y-4 h-fit lg:sticky lg:top-20">
          <h3 className="font-semibold">Resumo</h3>
          <ul className="space-y-2 text-sm max-h-48 overflow-y-auto">
            {items.map((it) => (
              <li key={`${it.productId}-${it.variantId ?? ""}`} className="flex justify-between gap-3">
                <span className="truncate">{it.name} × {it.quantity}</span>
                <span className="tabular-nums shrink-0">{formatBRL(it.unitPrice * it.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-border space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{formatBRL(total)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Entrega</span><span className="text-success">Grátis</span></div>
          </div>
          <div className="pt-3 border-t border-border flex justify-between font-semibold">
            <span>Total</span><span className="tabular-nums">{formatBRL(total)}</span>
          </div>
          <Button type="submit" className="w-full h-11 gap-2" disabled={submitting}>
            <Lock className="h-3.5 w-3.5" /> {submitting ? "Processando…" : "Finalizar pedido"}
          </Button>
          <p className="text-[11px] text-muted-foreground text-center">Pedido enviado para {tenant.name}.</p>
        </aside>
      </form>
    </div>
  );
}
