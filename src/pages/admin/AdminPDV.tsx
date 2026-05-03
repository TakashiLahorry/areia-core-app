import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { formatBRL } from "@/lib/format";
import {
  formatCurrencyMasked,
  parseCurrencyMaskedToCents,
} from "@/lib/currencyMask";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Minus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProduct } from "@/hooks/use-product";
import { useCustomer } from "@/hooks/use-customer";
import { useOrder } from "@/hooks/use-order";
import { OrderChannel, OrderStatus } from "@/types/order";
import type { Product } from "@/types/product";
import type { ManageOrderItemsDto } from "@/types/manage-order-items";

interface Line {
  itemId?: string;
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  qty: number;
}

export default function AdminPDV() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editOrderId = searchParams.get("editOrder");

  const { products, isLoading: productsLoading } = useProduct();
  const { customers, isLoading: customersLoading } = useCustomer();
  const {
    rawOrders,
    findOrder,
    handleCreate,
    handleUpdate,
    handleUpdateItems,
    isSaving,
  } = useOrder();

  const activeProducts = useMemo(
    () => products.filter((p) => p.active),
    [products],
  );
  const defaultClient = useMemo(
    () => customers.find((c) => c.isDefault) ?? customers[0],
    [customers],
  );

  const [editingOrderLoaded, setEditingOrderLoaded] = useState(false);
  const editingOrder = editOrderId
    ? rawOrders.find((o) => o.id === editOrderId)
    : null;

  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(
    "percent",
  );
  const [discountValue, setDiscountValue] = useState(0);
  const [discountDigits, setDiscountDigits] = useState("0");
  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);

  // Inicializa cliente padrão
  useEffect(() => {
    if (!selectedClientId && defaultClient && !editingOrder) {
      setSelectedClientId(defaultClient.id);
    }
  }, [defaultClient, selectedClientId, editingOrder]);

  const [originalLines, setOriginalLines] = useState<Line[]>([]);

  // Carrega pedido em edição
  useEffect(() => {
    if (!editOrderId || editingOrderLoaded) return;
    const apply = (order: typeof editingOrder) => {
      if (!order) return;
      const loaded: Line[] = order.items.map((item) => ({
        itemId: item.id,
        productId: item.product?.id,
        variantId: item.variant?.id,
        name: item.product?.name ?? "",
        price: item.unitPrice,
        qty: item.quantity,
      }));
      setLines(loaded);
      setOriginalLines(loaded);
      setSelectedClientId(order.customer?.id ?? "");
      setDiscountType(
        order.discountType === "percentage" ? "percent" : "fixed",
      );
      setDiscountValue(order.discount ?? 0);
      setEditingOrderLoaded(true);
    };

    if (editingOrder) {
      apply(editingOrder);
    } else {
      void findOrder(editOrderId).then(apply);
    }
  }, [editOrderId, editingOrder, editingOrderLoaded, findOrder]);

  const visible = activeProducts
    .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 12);
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const discountAmount =
    discountType === "percent"
      ? Math.round(subtotal * (discountValue / 100))
      : Math.min(subtotal, discountValue);
  const total = Math.max(0, subtotal - discountAmount);
  const isOnlineOrder = editingOrder?.channel === OrderChannel.ONLINE;
  const selectedCustomer = customers.find((c) => c.id === selectedClientId);

  const add = (p: Product) =>
    setLines((prev) => {
      const i = prev.findIndex((l) => l.productId === p.id);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { productId: p.id, name: p.name, price: p.price, qty: 1 },
      ];
    });

  const setQty = (id: string, qty: number) =>
    setLines((prev) =>
      prev.map((l) =>
        l.productId === id ? { ...l, qty: Math.max(1, qty) } : l,
      ),
    );
  const remove = (id: string) =>
    setLines((prev) => prev.filter((l) => l.productId !== id));

  const handleFinalizeClick = () => {
    if (!lines.length) {
      toast.error("Adicione pelo menos um produto");
      return;
    }
    if (!selectedClientId) {
      toast.error("Selecione um cliente");
      return;
    }
    setShowFinalizeDialog(true);
  };

  const buildPayload = (status: OrderStatus) => ({
    customer: selectedClientId,
    items: lines.map((l) => ({
      product: l.productId,
      variant: l.variantId,
      quantity: l.qty,
    })),
    status,
    channel: editingOrder?.channel ?? OrderChannel.PDV,
    subtotal,
    discount: discountValue,
    discountType:
      discountType === "percent" ? ("percentage" as const) : ("fixed" as const),
    total,
  });

  const buildItemsDiff = (): ManageOrderItemsDto => {
    const add: ManageOrderItemsDto["add"] = [];
    const update: ManageOrderItemsDto["update"] = [];
    const remove: ManageOrderItemsDto["remove"] = [];

    const originalById = new Map(
      originalLines.filter((l) => l.itemId).map((l) => [l.itemId!, l]),
    );
    const currentItemIds = new Set(
      lines.filter((l) => l.itemId).map((l) => l.itemId!),
    );

    // remoções
    for (const orig of originalLines) {
      if (orig.itemId && !currentItemIds.has(orig.itemId)) {
        remove.push(orig.itemId);
      }
    }

    // adições e updates
    for (const line of lines) {
      if (!line.itemId) {
        add.push({
          product: line.productId,
          variant: line.variantId,
          quantity: line.qty,
        });
      } else {
        const orig = originalById.get(line.itemId);
        if (
          orig &&
          (orig.qty !== line.qty ||
            orig.productId !== line.productId ||
            orig.variantId !== line.variantId)
        ) {
          update.push({
            id: line.itemId,
            product: line.productId,
            variant: line.variantId,
            quantity: line.qty,
          });
        }
      }
    }

    return {
      ...(add.length ? { add } : {}),
      ...(update.length ? { update } : {}),
      ...(remove.length ? { remove } : {}),
    };
  };

  const persistOrder = async (status: OrderStatus) => {
    const payload = buildPayload(status);
    if (editingOrder) {
      const diff = buildItemsDiff();
      const hasItemChanges =
        (diff.add?.length ?? 0) +
        (diff.update?.length ?? 0) +
        (diff.remove?.length ?? 0) >
        0;
      if (hasItemChanges) {
        const itemsResult = await handleUpdateItems(editingOrder.id, diff);
        if (!itemsResult) return null;
      }
      return await handleUpdate(editingOrder.id, payload);
    }
    return await handleCreate(payload);
  };

  const handlePendingOrder = async () => {
    const result = await persistOrder(OrderStatus.PENDING);
    if (!result) return;
    setShowFinalizeDialog(false);
    setLines([]);
    setOriginalLines([]);
  };

  const handleFinalizeOrder = async () => {
    const result = await persistOrder(OrderStatus.CONFIRMED);
    if (!result) return;

    setShowFinalizeDialog(false);

    const params = new URLSearchParams({
      orderId: result.id,
    });

    setTimeout(() => {
      navigate(`/admin/pedidos/recebimento?${params.toString()}`);
    }, 300);
  };

  const isLoading = productsLoading || customersLoading;

  return (
    <div className="grid lg:grid-cols-[1fr,380px] gap-5 max-w-[1400px]">
      {/* Catálogo rápido */}
      <div>
        <div className="mb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            {editingOrder ? "Editar pedido" : "PDV · Balcão"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {editingOrder
              ? `Pedido ${editingOrder.code}`
              : "Crie pedidos manualmente em segundos."}
          </p>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Bipar código ou buscar produto"
            className="pl-9 h-11 text-base"
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-4 mb-4 space-y-3">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
              Cliente
            </label>
            <Select
              value={selectedClientId}
              onValueChange={setSelectedClientId}
              disabled={isOnlineOrder || customersLoading}
            >
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                {customers.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.isDefault
                      ? `${client.name} (Padrão)`
                      : client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedCustomer && (
            <div className="grid gap-2 sm:grid-cols-3 text-sm text-muted-foreground">
              <div className="truncate">{selectedCustomer.name}</div>
              <div className="truncate">{selectedCustomer.phone || "—"}</div>
              <div className="truncate">{selectedCustomer.email || "—"}</div>
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {isLoading && visible.length === 0 ? (
            <div className="col-span-full text-sm text-muted-foreground py-8 text-center">
              Carregando produtos…
            </div>
          ) : visible.length === 0 ? (
            <div className="col-span-full text-sm text-muted-foreground py-8 text-center">
              Nenhum produto encontrado.
            </div>
          ) : (
            visible.map((p) => (
              <button
                key={p.id}
                onClick={() => add(p)}
                className="group rounded-xl border border-border bg-card p-3 text-left hover-lift"
              >
                <div className="aspect-square rounded-md bg-muted overflow-hidden mb-2.5">
                  {(p.imageUrl || p.images?.[0]) && (
                    <img
                      src={p.imageUrl || p.images?.[0]}
                      alt={p.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {formatBRL(p.price)}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <aside className="rounded-xl border border-border bg-card flex flex-col h-fit lg:sticky lg:top-20">
        <div className="p-4 border-b border-border">
          <div className="text-sm font-semibold">Pedido em aberto</div>
          <div className="text-xs text-muted-foreground">
            {lines.length} itens
          </div>
        </div>
        <div className="flex-1 max-h-[420px] overflow-y-auto divide-y divide-border">
          {lines.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              Selecione produtos para iniciar.
            </div>
          ) : (
            lines.map((l) => (
              <div key={l.productId} className="p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{l.name}</div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {formatBRL(l.price)}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setQty(l.productId, l.qty - 1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-7 text-center text-sm tabular-nums">
                    {l.qty}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setQty(l.productId, l.qty + 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground"
                  onClick={() => remove(l.productId)}
                >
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
              <label className="block text-xs uppercase tracking-wider text-muted-foreground">
                Tipo desc.
              </label>
              <Select
                value={discountType}
                onValueChange={(value: "percent" | "fixed") =>
                  setDiscountType(value)
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">%</SelectItem>
                  <SelectItem value="fixed">R$</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[120px,1fr] gap-2 items-end">
              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-wider text-muted-foreground">
                  {discountType === "percent" ? "Desconto (%)" : "Desconto (R$)"}
                </label>

                {discountType === "percent" ? (
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={discountValue}
                    onChange={(e) =>
                      setDiscountValue(
                        Math.max(0, Math.min(100, Number(e.target.value) || 0))
                      )
                    }
                    className="h-9"
                  />
                ) : (
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discountValue}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      setDiscountValue(isNaN(value) ? 0 : value);
                    }}
                    className="h-9"
                  />
                )}
              </div>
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
          <Button
            className="w-full h-11"
            onClick={handleFinalizeClick}
            disabled={!lines.length || isSaving}
          >
            {isSaving ? "Salvando…" : "Finalizar pedido"}
          </Button>
        </div>
      </aside>

      {/* Dialog de Finalização */}
      <AlertDialog
        open={showFinalizeDialog}
        onOpenChange={setShowFinalizeDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Como finalizar o pedido?</AlertDialogTitle>
            <AlertDialogDescription>
              Escolha se deseja deixar como pendente para edições posteriores ou
              finalizar para recebimento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={handlePendingOrder}
              disabled={isSaving}
            >
              Deixar como pendente
            </Button>
            <Button
              className="w-full"
              onClick={handleFinalizeOrder}
              disabled={isSaving}
            >
              Confirmar e receber
            </Button>
          </div>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
