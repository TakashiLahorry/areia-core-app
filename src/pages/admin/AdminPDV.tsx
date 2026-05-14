import { useRef } from "react";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
import { PDV_PAGE_SIZE, useAdminPdv } from "@/hooks/use-admin-pdv";
import { cn } from "@/lib/utils";
import { useStore } from "@/contexts/StoreContext";

export default function AdminPDV() {
  const { store } = useStore()
  const searchInputRef = useRef<HTMLInputElement>(null);
  const {
    navigate,
    searchWrapperRef,
    editingOrder,
    q,
    setQ,
    showSuggestions,
    setShowSuggestions,
    view,
    setView,
    page,
    setPage,
    variantPickerProduct,
    setVariantPickerProduct,
    lines,
    selectedClientId,
    setSelectedClientId,
    selectedPaymentPlanId,
    setSelectedPaymentPlanId,
    selectedPaymentPlan,
    isCrediarioPlan,
    canReceiveOnFinalize,
    canOfferBookletGeneration,
    generateBookletOnFinalize,
    setGenerateBookletOnFinalize,
    blockedCrediarioForConsumer,
    paymentPlans,
    discountType,
    discountValue,
    setDiscountValue,
    showFinalizeDialog,
    setShowFinalizeDialog,
    filteredProducts,
    totalPages,
    visibleProducts,
    suggestions,
    subtotal,
    discountAmount,
    total,
    deliveryFeeAmount,
    grandTotal,
    isOnlineOrder,
    selectedCustomer,
    customers,
    customersLoading,
    handleDiscountTypeChange,
    handleProductClick,
    commitSearchToCart,
    addLineFromVariantPicker,
    lineKey,
    setQty,
    removeLine,
    handleFinalizeClick,
    handlePendingOrder,
    handleFinalizeOrder,
    isLoading,
    isSaving,
  } = useAdminPdv();

  return (
    <div className="grid lg:grid-cols-[1fr,380px] gap-5 max-w-[1400px]">
      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/5 px-3 py-1 text-xs font-medium text-coral">
              <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
              Frente de caixa
            </span>
            <h2 className="mt-3 text-3xl md:text-4xl font-normal tracking-tight">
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
            <div className="inline-flex rounded-full border border-border bg-card p-0.5">
              <button
                onClick={() => setView("grid")}
                className={cn(
                  "h-8 w-8 grid place-items-center rounded-full transition-colors",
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
                  "h-8 w-8 grid place-items-center rounded-full transition-colors",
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

        <div ref={searchWrapperRef} className="relative mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                if (commitSearchToCart()) {
                  setQ("");
                  setShowSuggestions(false);
                  window.requestAnimationFrame(() => {
                    searchInputRef.current?.focus();
                  });
                }
              }}
              placeholder="<Quantidade>* nome ou código • Enter para adicionar"
              className="pl-9 h-11 text-base rounded-full border-border/80"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-20 mt-2 left-0 right-0 rounded-bento border border-border/70 bg-popover shadow-card max-h-72 overflow-y-auto">
                {suggestions.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      handleProductClick(p);
                      setQ("");
                      setShowSuggestions(false);
                      window.requestAnimationFrame(() => {
                        searchInputRef.current?.focus();
                      });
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
                        {p.variants?.length ? ` · ${p.variants.length} variantes` : ""}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            className="h-11 shrink-0 px-4"
            onClick={() => {
              if (commitSearchToCart()) {
                setQ("");
                setShowSuggestions(false);
                window.requestAnimationFrame(() => {
                  searchInputRef.current?.focus();
                });
              }
            }}
          >
            Adicionar
          </Button>
        </div>

        <div className="rounded-bento border border-border/60 bg-card p-4 mb-4 space-y-3 shadow-card">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
              Cliente
            </label>
            <Select
              value={selectedClientId}
              onValueChange={setSelectedClientId}
              disabled={isOnlineOrder || customersLoading}
            >
              <SelectTrigger className="h-10 rounded-full border-border/80">
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                {customers.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.isDefault ? `${client.name} (Padrão)` : client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
              Plano de pagamento
            </label>
            <Select
              value={selectedPaymentPlanId || "__none__"}
              onValueChange={(value) =>
                setSelectedPaymentPlanId(value === "__none__" ? "" : value)
              }
              disabled={isOnlineOrder}
            >
              <SelectTrigger className="h-10 rounded-full border-border/80">
                <SelectValue placeholder="Selecione um plano (opcional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Sem plano</SelectItem>
                {paymentPlans
                  .filter((plan) => plan.isActive)
                  .map((plan) => (
                    <SelectItem
                      key={plan.id}
                      value={plan.id}
                      disabled={Boolean(selectedCustomer?.isSystem) && plan.type === "crediario"}
                    >
                      {plan.name} ({plan.type})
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
          {selectedPaymentPlan && (
            <div className="text-xs text-muted-foreground">
              {selectedPaymentPlan.generateInstallments
                ? `Plano com ${selectedPaymentPlan.quantityInstallments} parcela(s).`
                : "Plano sem parcelamento."}
            </div>
          )}
          {blockedCrediarioForConsumer && (
            <div className="text-xs text-destructive">
              Cliente consumidor nao pode utilizar plano de crediario.
            </div>
          )}
        </div>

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
                className="group rounded-bento border border-border/60 bg-card p-3 text-left hover-lift shadow-card"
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
          <div className="rounded-bento border border-border/60 bg-card divide-y divide-border overflow-hidden shadow-card">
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

        {filteredProducts.length > PDV_PAGE_SIZE && (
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

      <aside className="rounded-bento border border-border/60 bg-card flex flex-col h-fit lg:sticky lg:top-20 shadow-card">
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
          {isOnlineOrder && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Frete (pedido online)</span>
              <span className="tabular-nums">
                {deliveryFeeAmount > 0 ? formatBRL(deliveryFeeAmount) : "Retirada / sem frete"}
              </span>
            </div>
          )}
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
            <span className="tabular-nums">{formatBRL(grandTotal)}</span>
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
                if (variantPickerProduct) addLineFromVariantPicker(variantPickerProduct);
                setVariantPickerProduct(null);
                window.requestAnimationFrame(() => {
                  searchInputRef.current?.focus();
                });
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
                  addLineFromVariantPicker(variantPickerProduct, v);
                  setVariantPickerProduct(null);
                  window.requestAnimationFrame(() => {
                    searchInputRef.current?.focus();
                  });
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

      <AlertDialog
        open={showFinalizeDialog}
        onOpenChange={setShowFinalizeDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Como finalizar o pedido?</AlertDialogTitle>
            <AlertDialogDescription>
              {canReceiveOnFinalize
                ? "Escolha se deseja deixar como pendente para edições posteriores ou finalizar para recebimento."
                : "Plano de crediário selecionado: confirme o pedido para gerar o contas a receber."}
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
            {canOfferBookletGeneration && (
              <label className="flex items-start gap-2 rounded-md border border-border p-3 text-sm">
                <Checkbox
                  checked={generateBookletOnFinalize}
                  onCheckedChange={(checked) => setGenerateBookletOnFinalize(checked === true)}
                  className="mt-0.5"
                />
                <span>
                  Gerar carnê automaticamente após confirmar o pedido.
                </span>
              </label>
            )}
            {canReceiveOnFinalize ? (
              <Button
                className="w-full"
                onClick={() => void handleFinalizeOrder()}
                disabled={isSaving}
              >
                Confirmar e receber
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={() =>
                  void handleFinalizeOrder({
                    redirectToPayment: false,
                    generateBooklet: generateBookletOnFinalize,
                  })
                }
                disabled={isSaving}
              >
                Confirmar pedido (crediário)
              </Button>
            )}
            {isCrediarioPlan && (
              <p className="text-xs text-muted-foreground">
                Pedidos em crediário não passam por recebimento imediato no checkout.
              </p>
            )}
          </div>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
