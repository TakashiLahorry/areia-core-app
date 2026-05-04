import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  Receipt,
} from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
import type { ProductVariant } from "@/types/product-variant";
import type { ManageOrderItemsDto } from "@/types/manage-order-items";
import { cn } from "@/lib/utils";

interface Line {
  itemId?: string;
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  qty: number;
}

const PAGE_SIZE = 10;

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
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [variantPickerProduct, setVariantPickerProduct] =
    useState<Product | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [originalLines, setOriginalLines] = useState<Line[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(
    "percent",
  );
  const [discountValue, setDiscountValue] = useState(0);
  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

  // Fechar sugestões ao clicar fora
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Inicializa cliente padrão
  useEffect(() => {
    if (!selectedClientId && defaultClient && !editingOrder) {
      setSelectedClientId(defaultClient.id);
    }
  }, [defaultClient, selectedClientId, editingOrder]);

  // Carrega pedido em edição
  useEffect(() => {
    if (!editOrderId || editingOrderLoaded) return;
    const apply = (order: typeof editingOrder) => {
      if (!order) return;
      const loaded: Line[] = order.items.map((item) => ({
        itemId: item.id,
        productId: item.product?.id,
        variantId: item.variant?.id,
        name: item.variant
          ? `${item.product?.name ?? ""} · ${item.variant.name}`
          : item.product?.name ?? "",
        price: item.unitPrice,
        qty: item.quantity,
      }));
      setLines(loaded);
      setOriginalLines(loaded);
      setSelectedClientId(order.customer?.id ?? "");
      setDiscountType(
        order.discountType === "percentage" ? "percent" : "fixed",
      );
      setDiscountValue(Number(order.discount) || 0);
      setEditingOrderLoaded(true);
    };

    if (editingOrder) {
      apply(editingOrder);
    } else {
      void findOrder(editOrderId).then(apply);
    }
  }, [editOrderId, editingOrder, editingOrderLoaded, findOrder]);

  // Reset paginação ao buscar
  useEffect(() => {
    setPage(1);
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.key.toLowerCase() !== "r") return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, [contenteditable=true]")) return;
      e.preventDefault();
      navigate("/admin/recebimentos");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  const filteredProducts = useMemo(
    () =>
      activeProducts.filter((p) =>
        p.name.toLowerCase().includes(q.toLowerCase()),
      ),
    [activeProducts, q],
  );

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const visibleProducts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, page]);

  const suggestions = useMemo(() => {
    if (!q.trim()) return [];
    return filteredProducts.slice(0, 8);
  }, [filteredProducts, q]);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const discountAmount =
    discountType === "percent"
      ? Math.round(subtotal * (discountValue / 100))
      : Math.min(subtotal, discountValue);
  const total = Math.max(0, subtotal - discountAmount);
  const isOnlineOrder = editingOrder?.channel === OrderChannel.ONLINE;
  const selectedCustomer = customers.find((c) => c.id === selectedClientId);

  // Conversão automática de tipo de desconto
  const handleDiscountTypeChange = (next: "percent" | "fixed") => {
    if (next === discountType) return;
    if (subtotal <= 0) {
      setDiscountType(next);
      return;
    }
    if (next === "percent") {
      // fixed -> percent
      const pct = Math.min(100, Math.round((discountValue / subtotal) * 100));
      setDiscountValue(pct);
    } else {
      // percent -> fixed (em reais, com 2 casas)
      const fixed = Number(((subtotal * discountValue) / 100).toFixed(2));
      setDiscountValue(fixed);
    }
    setDiscountType(next);
  };

  const addLine = (p: Product, variant?: ProductVariant) => {
    const variantId = variant?.id;
    setLines((prev) => {
      const i = prev.findIndex(
        (l) => l.productId === p.id && l.variantId === variantId,
      );
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          variantId,
          name: variant ? `${p.name} · ${variant.name}` : p.name,
          price: variant?.price ?? p.price,
          qty: 1,
        },
      ];
    });
  };

  const handleProductClick = (p: Product) => {
    if (p.variants && p.variants.length > 0) {
      setVariantPickerProduct(p);
      return;
    }
    addLine(p);
  };

  const lineKey = (l: Line) => `${l.productId}::${l.variantId ?? ""}`;
  const setQty = (key: string, qty: number) =>
    setLines((prev) =>
      prev.map((l) =>
        lineKey(l) === key ? { ...l, qty: Math.max(1, qty) } : l,
      ),
    );
  const removeLine = (key: string) =>
    setLines((prev) => prev.filter((l) => lineKey(l) !== key));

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

    for (const orig of originalLines) {
      if (orig.itemId && !currentItemIds.has(orig.itemId)) {
        remove.push(orig.itemId);
      }
    }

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
    const params = new URLSearchParams({ orderId: result.id });
    setTimeout(() => {
      navigate(`/admin/pedidos/recebimento?${params.toString()}`);
    }, 300);
  };

  const isLoading = productsLoading || customersLoading;

  return (
    <div className="grid lg:grid-cols-[1fr,380px] gap-5 max-w-[1400px]">
      {/* Catálogo rápido */}
      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {editingOrder ? "Editar pedido" : "PDV · Balcão"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {editingOrder
                ? `Pedido ${editingOrder.code}`
                : "Crie pedidos manualmente em segundos."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => navigate("/admin/recebimentos")}
              title="Lista de recebimentos (Alt+R)"
            >
              <Receipt className="h-4 w-4" />
              Recebimentos
            </Button>
            <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            <button
              onClick={() => setView("grid")}
              className={cn(
                "h-8 w-8 grid place-items-center rounded-sm transition-colors",
                view === "grid"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-label="Visualizar em grade"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView("list")}
              className={cn(
                "h-8 w-8 grid place-items-center rounded-sm transition-colors",
                view === "list"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-label="Visualizar em lista"
            >
              <List className="h-4 w-4" />
            </button>
            </div>
          </div>
        </div>

        <div ref={searchWrapperRef} className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Bipar código ou buscar produto"
            className="pl-9 h-11 text-base"
          />
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-20 mt-1 left-0 right-0 rounded-lg border border-border bg-popover shadow-lg max-h-72 overflow-y-auto">
              {suggestions.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    handleProductClick(p);
                    setQ("");
                    setShowSuggestions(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-muted/40 border-b border-border last:border-0"
                >
                  <div className="h-9 w-9 rounded bg-muted overflow-hidden shrink-0">
                    {(p.imageUrl || p.images?.[0]) && (
                      <img
                        src={p.imageUrl || p.images?.[0]}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatBRL(p.price)}
                      {p.variants?.length
                        ? ` · ${p.variants.length} variantes`
                        : ""}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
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

        {/* Lista de produtos */}
        {isLoading && visibleProducts.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">
            Carregando produtos…
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">
            Nenhum produto encontrado.
          </div>
        ) : view === "grid" ? (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map((p) => (
              <button
                key={p.id}
                onClick={() => handleProductClick(p)}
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
                  {p.variants?.length ? (
                    <span className="ml-1 text-[10px] uppercase tracking-wide">
                      · variantes
                    </span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
            {visibleProducts.map((p) => (
              <button
                key={p.id}
                onClick={() => handleProductClick(p)}
                className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/30 transition-colors"
              >
                <div className="h-12 w-12 rounded bg-muted overflow-hidden shrink-0">
                  {(p.imageUrl || p.images?.[0]) && (
                    <img
                      src={p.imageUrl || p.images?.[0]}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.variants?.length ? `${p.variants.length} variantes` : "Sem variantes"}
                  </div>
                </div>
                <div className="text-sm tabular-nums">{formatBRL(p.price)}</div>
                <Plus className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        {/* Paginação */}
        {filteredProducts.length > PAGE_SIZE && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Página {page} de {totalPages} · {filteredProducts.length} produtos
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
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
            lines.map((l) => {
              const key = lineKey(l);
              return (
                <div key={key} className="p-3 flex items-center gap-3">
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
                      onClick={() => setQty(key, l.qty - 1)}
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
                      onClick={() => setQty(key, l.qty + 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground"
                    onClick={() => removeLine(key)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              );
            })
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
                  handleDiscountTypeChange(value)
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
                      Math.max(
                        0,
                        Math.min(100, Number(e.target.value) || 0),
                      ),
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

      {/* Variant picker */}
      <Dialog
        open={!!variantPickerProduct}
        onOpenChange={(o) => !o && setVariantPickerProduct(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Selecione uma variante</DialogTitle>
            <DialogDescription>
              {variantPickerProduct?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            <button
              onClick={() => {
                if (variantPickerProduct) addLine(variantPickerProduct);
                setVariantPickerProduct(null);
              }}
              className="w-full flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/30"
            >
              <span className="text-sm font-medium">Sem variante (padrão)</span>
              <span className="text-sm tabular-nums">
                {formatBRL(variantPickerProduct?.price ?? 0)}
              </span>
            </button>
            {variantPickerProduct?.variants?.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  addLine(variantPickerProduct, v);
                  setVariantPickerProduct(null);
                }}
                className="w-full flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/30"
              >
                <div className="flex items-center gap-3">
                  {v.imageUrl ? (
                    <img
                      src={v.imageUrl}
                      alt={v.name}
                      className="h-9 w-9 rounded object-cover"
                    />
                  ) : null}
                  <div className="text-sm font-medium">{v.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm tabular-nums">{formatBRL(v.price)}</div>
                  <div className="text-xs text-muted-foreground">
                    Estoque: {v.stock}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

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
