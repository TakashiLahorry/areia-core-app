import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useProduct } from "@/hooks/use-product";
import { useCustomer } from "@/hooks/use-customer";
import { useOrder } from "@/hooks/use-order";
import { usePaymentPlan } from "@/hooks/use-payment-plan";
import { OrderChannel, OrderFulfillment, OrderStatus } from "@/types/order";
import { accountsReceivableService } from "@/service";
import type { Product } from "@/types/product";
import type { ProductVariant } from "@/types/product-variant";
import type { ManageOrderItemsDto } from "@/types/manage-order-items";
import {
  parsePdvQuantityPrefix,
  findProductOrVariantByBarCode,
  pdvProductsMatchingSearch,
} from "@/lib/pdv-search";
import { useStore } from "@/contexts/StoreContext";

export interface PdvLine {
  itemId?: string;
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  qty: number;
}

export const PDV_PAGE_SIZE = 8;

export function useAdminPdv() {
  const { store } = useStore();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editOrderId = searchParams.get("editOrder");

  const { products, isLoading: productsLoading } = useProduct();
  const { customers, isLoading: customersLoading } = useCustomer();
  const { paymentPlans, isLoading: paymentPlansLoading } = usePaymentPlan();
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
  const editingOrder = editOrderId ? rawOrders.find((o) => o.id === editOrderId) : null;

  const [q, setQ] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [variantPickerProduct, setVariantPickerProduct] = useState<Product | null>(null);
  const pendingPdvQtyRef = useRef(1);
  const [lines, setLines] = useState<PdvLine[]>([]);
  const [originalLines, setOriginalLines] = useState<PdvLine[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [selectedPaymentPlanId, setSelectedPaymentPlanId] = useState<string>("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState(0);
  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);
  const [generateBookletOnFinalize, setGenerateBookletOnFinalize] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!selectedClientId && defaultClient && !editingOrder) {
      setSelectedClientId(defaultClient.id);
    }
  }, [defaultClient, selectedClientId, editingOrder]);

  useEffect(() => {
    if (editingOrder || selectedPaymentPlanId) return;
    const defaultPlan = paymentPlans.find((plan) => plan.isActive && plan.isDefault);
    if (defaultPlan) {
      setSelectedPaymentPlanId(defaultPlan.id);
    }
  }, [editingOrder, paymentPlans, selectedPaymentPlanId]);

  useEffect(() => {
    if (!editOrderId || editingOrderLoaded) return;
    const apply = (order: typeof editingOrder) => {
      if (!order) return;
      const loaded: PdvLine[] = order.items.map((item) => ({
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
      setSelectedPaymentPlanId(order.paymentPlan?.id ?? "");
      const dt = String(order.discountType ?? "").toLowerCase();
      setDiscountType(dt === "percentage" || dt === "percent" ? "percent" : "fixed");
      setDiscountValue(Number(order.discount) || 0);
      setEditingOrderLoaded(true);
    };

    if (editingOrder) {
      apply(editingOrder);
    } else {
      void findOrder(editOrderId).then(apply);
    }
  }, [editOrderId, editingOrder, editingOrderLoaded, findOrder]);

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

  const { term: qSearchTerm } = useMemo(() => parsePdvQuantityPrefix(q), [q]);

  const filteredProducts = useMemo(() => {
    if (!qSearchTerm.trim()) return activeProducts;
    return pdvProductsMatchingSearch(activeProducts, qSearchTerm);
  }, [activeProducts, qSearchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PDV_PAGE_SIZE));
  const visibleProducts = useMemo(() => {
    const start = (page - 1) * PDV_PAGE_SIZE;
    return filteredProducts.slice(start, start + PDV_PAGE_SIZE);
  }, [filteredProducts, page]);

  const suggestions = useMemo(() => {
    if (!qSearchTerm.trim()) return [];
    return filteredProducts.slice(0, 8);
  }, [filteredProducts, qSearchTerm]);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const discountAmount =
    discountType === "percent"
      ? Number((subtotal * (discountValue / 100)).toFixed(2))
      : Math.min(subtotal, Math.max(0, Number(discountValue) || 0));
  const total = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));
  const isOnlineOrder = editingOrder?.channel === OrderChannel.ONLINE;
  const resolvedOnlineFulfillment =
    editingOrder?.fulfillment ??
    (isOnlineOrder && Number(editingOrder?.deliveryFee ?? 0) > 0
      ? OrderFulfillment.DELIVERY
      : OrderFulfillment.PICKUP);
  const onlineUsesDeliveryFee =
    isOnlineOrder && resolvedOnlineFulfillment === OrderFulfillment.DELIVERY;
  const deliveryFeeAmount = onlineUsesDeliveryFee
    ? Number(editingOrder?.deliveryFee ?? store?.deliveryFee ?? 0) || 0
    : 0;
  const grandTotal = Number((total + deliveryFeeAmount).toFixed(2));
  const selectedCustomer = customers.find((c) => c.id === selectedClientId);
  const selectedPaymentPlan = paymentPlans.find((p) => p.id === selectedPaymentPlanId);
  const isCrediarioPlan = selectedPaymentPlan?.type === "crediario";
  const canReceiveOnFinalize = !isCrediarioPlan;
  const canOfferBookletGeneration = Boolean(
    isCrediarioPlan &&
    selectedPaymentPlan?.generateInstallments &&
    selectedPaymentPlan?.printsPaymentBooklet,
  );
  const blockedCrediarioForConsumer =
    Boolean(selectedCustomer?.isSystem) && selectedPaymentPlan?.type === "crediario";

  useEffect(() => {
    setGenerateBookletOnFinalize(canOfferBookletGeneration);
  }, [canOfferBookletGeneration]);

  useEffect(() => {
    if (!blockedCrediarioForConsumer) return;
    setSelectedPaymentPlanId("");
    toast.error("Cliente consumidor não pode comprar com plano de crediário.");
  }, [blockedCrediarioForConsumer]);

  const handleDiscountTypeChange = useCallback(
    (next: "percent" | "fixed") => {
      if (next === discountType) return;
      if (subtotal <= 0) {
        setDiscountType(next);
        return;
      }
      if (next === "percent") {
        const pct = Math.min(100, Math.round((discountValue / subtotal) * 100));
        setDiscountValue(pct);
      } else {
        const fixed = Number(((subtotal * discountValue) / 100).toFixed(2));
        setDiscountValue(fixed);
      }
      setDiscountType(next);
    },
    [discountType, subtotal, discountValue],
  );

  const addLine = useCallback((p: Product, variant?: ProductVariant, addQty = 1) => {
    const variantId = variant?.id;
    const n = Math.max(1, addQty);
    setLines((prev) => {
      const i = prev.findIndex((l) => l.productId === p.id && l.variantId === variantId);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + n };
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          variantId,
          name: variant ? `${p.name} · ${variant.name}` : p.name,
          price: variant?.price ?? p.price,
          qty: n,
        },
      ];
    });
  }, []);

  const handleProductClick = useCallback(
    (p: Product) => {
      const { qty } = parsePdvQuantityPrefix(q);
      pendingPdvQtyRef.current = qty;

      const byBarcode = findProductOrVariantByBarCode(activeProducts, qSearchTerm.trim());
      if (
        byBarcode &&
        byBarcode.product.id === p.id &&
        byBarcode.variant
      ) {
        addLine(byBarcode.product, byBarcode.variant, qty);
        return;
      }

      if (p.variants && p.variants.length > 0) {
        setVariantPickerProduct(p);
        return;
      }
      addLine(p, undefined, qty);
    },
    [addLine, activeProducts, q, qSearchTerm],
  );

  const commitSearchToCart = useCallback((): boolean => {
    const { qty, term } = parsePdvQuantityPrefix(q);
    pendingPdvQtyRef.current = qty;
    const t = term.trim();
    if (!t) {
      toast.warning("Informe código, nome ou use quantidade* seguido do produto.");
      return false;
    }

    const barcodeHit = findProductOrVariantByBarCode(activeProducts, t);
    if (barcodeHit) {
      if (barcodeHit.variant) {
        addLine(barcodeHit.product, barcodeHit.variant, qty);
      } else if (barcodeHit.product.variants && barcodeHit.product.variants.length > 0) {
        setVariantPickerProduct(barcodeHit.product);
      } else {
        addLine(barcodeHit.product, undefined, qty);
      }
      return true;
    }

    const list = pdvProductsMatchingSearch(activeProducts, t);
    if (list.length === 1) {
      const sole = list[0];
      if (sole.variants && sole.variants.length > 0) {
        setVariantPickerProduct(sole);
      } else {
        addLine(sole, undefined, qty);
      }
      return true;
    }

    const firstSuggestion = filteredProducts.slice(0, 8)[0];
    if (firstSuggestion) {
      handleProductClick(firstSuggestion);
      return true;
    }

    toast.error("Nenhum produto encontrado para adicionar.");
    return false;
  }, [activeProducts, addLine, filteredProducts, handleProductClick, q]);

  const addLineFromVariantPicker = useCallback(
    (p: Product, variant?: ProductVariant) => addLine(p, variant, pendingPdvQtyRef.current),
    [addLine],
  );

  const lineKey = useCallback((l: PdvLine) => `${l.productId}::${l.variantId ?? ""}`, []);

  const setQty = useCallback(
    (key: string, qty: number) =>
      setLines((prev) =>
        prev.map((l) => (lineKey(l) === key ? { ...l, qty: Math.max(1, qty) } : l)),
      ),
    [lineKey],
  );

  const removeLine = useCallback(
    (key: string) => setLines((prev) => prev.filter((l) => lineKey(l) !== key)),
    [lineKey],
  );

  const handleFinalizeClick = useCallback(() => {
    if (!lines.length) {
      toast.error("Adicione pelo menos um produto");
      return;
    }
    if (!selectedClientId) {
      toast.error("Selecione um cliente");
      return;
    }
    setShowFinalizeDialog(true);
  }, [lines.length, selectedClientId]);

  const buildPayload = useCallback(
    (status: OrderStatus) => {
      const channel = editingOrder?.channel ?? OrderChannel.PDV;
      const isOnline = channel === OrderChannel.ONLINE;
      const fulfillment =
        editingOrder?.fulfillment ??
        (isOnline && Number(editingOrder?.deliveryFee ?? 0) > 0
          ? OrderFulfillment.DELIVERY
          : OrderFulfillment.PICKUP);
      const fee =
        isOnline && fulfillment === OrderFulfillment.DELIVERY
          ? Number(editingOrder?.deliveryFee ?? store?.deliveryFee ?? 0) || 0
          : 0;

      return {
        customer: selectedClientId,
        paymentPlan: selectedPaymentPlanId || undefined,
        items: lines.map((l) => ({
          product: l.productId,
          variant: l.variantId,
          quantity: l.qty,
        })),
        status,
        channel,
        fulfillment: isOnline ? fulfillment : OrderFulfillment.PICKUP,
        subtotal: Number(subtotal.toFixed(2)),
        discount: discountValue,
        discountType: discountType === "percent" ? ("percentage" as const) : ("fixed" as const),
        total: Number((total + fee).toFixed(2)),
        ...(isOnline ? { deliveryFee: fee } : {}),
      };
    },
    [
      selectedClientId,
      selectedPaymentPlanId,
      lines,
      editingOrder?.channel,
      editingOrder?.fulfillment,
      editingOrder?.deliveryFee,
      subtotal,
      discountValue,
      discountType,
      total,
      store?.deliveryFee,
    ],
  );

  const buildItemsDiff = useCallback((): ManageOrderItemsDto => {
    const add: ManageOrderItemsDto["add"] = [];
    const update: ManageOrderItemsDto["update"] = [];
    const remove: ManageOrderItemsDto["remove"] = [];

    const originalById = new Map(
      originalLines.filter((l) => l.itemId).map((l) => [l.itemId!, l]),
    );
    const currentItemIds = new Set(lines.filter((l) => l.itemId).map((l) => l.itemId!));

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
  }, [originalLines, lines]);

  const persistOrder = useCallback(
    async (status: OrderStatus) => {
      const payload = buildPayload(status);
      if (editingOrder) {
        const diff = buildItemsDiff();
        const hasItemChanges =
          (diff.add?.length ?? 0) + (diff.update?.length ?? 0) + (diff.remove?.length ?? 0) > 0;
        if (hasItemChanges) {
          const itemsResult = await handleUpdateItems(editingOrder.id, diff);
          if (!itemsResult) return null;
        }
        return await handleUpdate(editingOrder.id, payload);
      }
      return await handleCreate(payload);
    },
    [buildPayload, editingOrder, buildItemsDiff, handleUpdateItems, handleUpdate, handleCreate],
  );

  const tryGenerateBookletForOrder = useCallback(
    async (orderId: string) => {
      if (!store?.id) return;
      try {
        const accountsRes = await accountsReceivableService.findAccountsReceivables(store.id);
        const orderAccount = (accountsRes.data ?? []).find(
          (account) => account.order?.id === orderId,
        );
        if (!orderAccount) {
          toast.warning("Conta a receber não encontrada para gerar o carnê.");
          return;
        }

        const { buffer } = await accountsReceivableService.getBookletPdf(orderAccount.id);
        const blob = new Blob([buffer], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (error) {
        console.error(error);
        toast.error("Não foi possível gerar o carnê automaticamente.");
      }
    },
    [store?.id],
  );

  const handlePendingOrder = useCallback(async () => {
    const result = await persistOrder(OrderStatus.PENDING);
    if (!result) return;
    setShowFinalizeDialog(false);
    setLines([]);
    setOriginalLines([]);
  }, [persistOrder]);

  const handleFinalizeOrder = useCallback(async (options?: { redirectToPayment?: boolean; generateBooklet?: boolean }) => {
    const redirectToPayment = options?.redirectToPayment ?? true;
    const shouldGenerateBooklet = options?.generateBooklet ?? false;
    const result = await persistOrder(OrderStatus.CONFIRMED);
    if (!result) return;
    setShowFinalizeDialog(false);
    if (shouldGenerateBooklet && canOfferBookletGeneration) {
      await tryGenerateBookletForOrder(result.id);
    }

    if (redirectToPayment) {
      const params = new URLSearchParams({ orderId: result.id });
      setTimeout(() => {
        navigate(`/admin/pedidos/recebimento?${params.toString()}`);
      }, 300);
      return;
    }

    setLines([]);
    setOriginalLines([]);
    toast.success("Pedido confirmado no crediário.");
  }, [persistOrder, navigate, canOfferBookletGeneration, tryGenerateBookletForOrder]);

  const isLoading = productsLoading || customersLoading || paymentPlansLoading;

  return {
    navigate,
    searchWrapperRef,
    editOrderId,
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
    addLine,
    addLineFromVariantPicker,
    lineKey,
    setQty,
    removeLine,
    handleFinalizeClick,
    handlePendingOrder,
    handleFinalizeOrder,
    isLoading,
    isSaving,
  };
}
