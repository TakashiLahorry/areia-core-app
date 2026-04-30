import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CURRENT_TENANT_ID, getProductsByTenant, getOrdersByTenant, getClientsByTenant } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { formatCurrencyMasked, parseCurrencyMaskedToCents } from "@/lib/currencyMask";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Minus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

interface Line { productId: string; name: string; price: number; qty: number; }

export default function AdminPDV() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editOrderId = searchParams.get("editOrder");
  
  const products = getProductsByTenant(CURRENT_TENANT_ID).filter((p) => p.active);
  const allOrders = getOrdersByTenant(CURRENT_TENANT_ID);
  const editingOrder = editOrderId ? allOrders.find(o => o.id === editOrderId) : null;
  const clients = getClientsByTenant(CURRENT_TENANT_ID);
  const defaultClient = clients.find((client) => client.isDefault) ?? clients[0];

  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>(
    editingOrder ? editingOrder.items.map(item => ({
      productId: item.productId,
      name: item.name,
      price: item.unitPrice,
      qty: item.quantity,
    })) : []
  );
  const [selectedClientId, setSelectedClientId] = useState(
    editingOrder?.channel === "online" ? "__online_customer__" : (defaultClient?.id ?? ""),
  );
  const [customerName, setCustomerName] = useState(editingOrder?.customer.name || defaultClient?.name || "");
  const [customerPhone, setCustomerPhone] = useState(editingOrder?.customer.phone || defaultClient?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(editingOrder?.customer.email || "");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState(0);
  
  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);

  const visible = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 12);
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const discountAmount = discountType === "percent"
    ? Math.round(subtotal * (discountValue / 100))
    : Math.min(subtotal, discountValue);
  const total = Math.max(0, subtotal - discountAmount);
  const isOnlineOrder = editingOrder?.channel === "online";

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

  const handleFinalizeClick = () => {
    if (!lines.length) {
      toast.error("Adicione pelo menos um produto");
      return;
    }
    setShowFinalizeDialog(true);
  };

  const handlePendingOrder = () => {
    if (!customerName.trim()) {
      toast.error("Informe o nome do cliente");
      return;
    }

    const orderCode = `#${Math.random().toString().slice(2, 6).toUpperCase()}`;
    toast.success(`Pedido ${orderCode} criado como pendente · ${formatBRL(total)}`);
    setShowFinalizeDialog(false);
    setLines([]);
  };

  const handleFinalizeOrder = () => {
    if (!customerName.trim()) {
      toast.error("Informe o nome do cliente");
      return;
    }

    const orderCode = `#${Math.random().toString().slice(2, 6).toUpperCase()}`;
    toast.success(`Pedido ${orderCode} criado · ${formatBRL(total)}`);
    setShowFinalizeDialog(false);

    const params = new URLSearchParams({
      source: "pdv",
      total: String(total),
      customerName,
      customerPhone,
      customerEmail,
      discountType,
      discountValue: String(discountValue),
      subtotal: String(subtotal),
    });

    setTimeout(() => {
      navigate(`/admin/pedidos/recebimento?${params.toString()}`);
    }, 500);
  };

  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    if (clientId === "__online_customer__") return;
    const selectedClient = clients.find((client) => client.id === clientId);
    if (!selectedClient) return;
    setCustomerName(selectedClient.name);
    setCustomerPhone(selectedClient.phone || "");
    setCustomerEmail(selectedClient.email || "");
  };

  return (
    <div className="grid lg:grid-cols-[1fr,380px] gap-5 max-w-[1400px]">
      {/* Catálogo rápido */}
      <div>
        <div className="mb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            {editingOrder ? "Editar pedido" : "PDV · Balcão"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {editingOrder ? `Pedido ${editingOrder.code}` : "Crie pedidos manualmente em segundos."}
          </p>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Bipar código ou buscar produto" className="pl-9 h-11 text-base" />
        </div>

        <div className="rounded-xl border border-border bg-card p-4 mb-4 space-y-3">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5">Cliente</label>
            <Select
              value={selectedClientId}
              onValueChange={handleClientSelect}
              disabled={isOnlineOrder}
            >
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                {isOnlineOrder && (
                  <SelectItem value="__online_customer__">Cliente do pedido online</SelectItem>
                )}
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.isDefault ? `${client.name} (Padrão)` : client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Input
              placeholder="Nome do cliente"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="h-10 sm:col-span-1"
              disabled={isOnlineOrder}
            />
            <Input
              placeholder="Telefone/WhatsApp"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="h-10"
              disabled={isOnlineOrder}
            />
            <Input
              type="email"
              placeholder="Email (opcional)"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="h-10"
              disabled={isOnlineOrder}
            />
          </div>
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
            <span className="tabular-nums">{formatBRL(subtotal)}</span>
          </div>
          <div className="grid grid-cols-[120px,1fr] gap-2 items-end">
            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-wider text-muted-foreground">Tipo desc.</label>
              <Select value={discountType} onValueChange={(value: "percent" | "fixed") => setDiscountType(value)}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">%</SelectItem>
                  <SelectItem value="fixed">R$</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-wider text-muted-foreground">
                {discountType === "percent" ? "Desconto (%)" : "Desconto (R$)"}
              </label>
              <Input
                type={discountType === "percent" ? "number" : "text"}
                min="0"
                max={discountType === "percent" ? "100" : undefined}
                step={discountType === "percent" ? "1" : undefined}
                value={discountType === "percent" ? discountValue : formatCurrencyMasked(discountValue)}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (discountType === "percent") {
                    setDiscountValue(Math.max(0, Math.min(100, Number(raw) || 0)));
                  } else {
                    setDiscountValue(parseCurrencyMaskedToCents(raw));
                  }
                }}
                className="h-9"
              />
            </div>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Desconto</span>
              <span className="tabular-nums">-{formatBRL(discountAmount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatBRL(total)}</span>
          </div>
          <Button className="w-full h-11" onClick={handleFinalizeClick} disabled={!lines.length}>
            Finalizar pedido
          </Button>
        </div>
      </aside>

      {/* Dialog de Finalização */}
      <AlertDialog open={showFinalizeDialog} onOpenChange={setShowFinalizeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Como finalizar o pedido?</AlertDialogTitle>
            <AlertDialogDescription>
              Escolha se deseja deixar como pendente para edições posteriores ou finalizar para recebimento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3">
            <Button variant="outline" className="w-full" onClick={handlePendingOrder}>
              Deixar como pendente
            </Button>
            <Button className="w-full" onClick={handleFinalizeOrder}>
              Confirmar e receber
            </Button>
          </div>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
