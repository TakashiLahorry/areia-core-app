import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTenant } from "@/contexts/TenantTheme";
import { usePublicStore } from "@/contexts/PublicStoreContext";
import { useCart } from "@/contexts/Cart";
import { CATALOG_PRICE_ON_REQUEST, formatBRL, formatCatalogLineTotal } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { customerService, orderService, paymentFormService } from "@/service";
import type { PaymentForm } from "@/types/payment-form";
import { OrderChannel, OrderFulfillment, OrderStatus } from "@/types/order";
import type { CreateCustomerDto } from "@/types/customer";
import {
  digitsOnly,
  formatCepDisplay,
  formatPhoneDisplay,
  formatWhatsappDisplay,
  isValidBrazilPhoneLength,
  isValidWhatsappTenDigits,
  mobileDigitsToWhatsappDisplayDigits,
  phoneToNationalPayload,
  whatsappPayloadFromMobileDigits,
  whatsappPayloadFromTenDigits,
  normalizePhoneFromApi,
  normalizeWhatsappFromApi,
} from "@/lib/brazil-contact";
import { fetchViaCep } from "@/lib/viacep";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildNovoPedidoWhatsappMessage,
  notifyStoreNewOnlineOrder,
} from "@/lib/storefront-order-platform-notify";
import { getUserFacingApiMessage } from "@/lib/api-error";

export default function StoreCheckout() {
  const tenant = useTenant();
  const navigate = useNavigate();
  const { store } = usePublicStore();
  const { items, total, clear } = useCart();
  const cartHidesAnyPrice = useMemo(() => items.some((it) => it.showPriceInCatalog === false), [items]);

  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [phoneIsWhatsapp, setPhoneIsWhatsapp] = useState(true);
  const [whatsappDigits, setWhatsappDigits] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [stateUf, setStateUf] = useState("");
  const [cepDigits, setCepDigits] = useState("");
  const [paymentForms, setPaymentForms] = useState<PaymentForm[]>([]);
  const [paymentFormsLoading, setPaymentFormsLoading] = useState(false);
  const [selectedPaymentFormId, setSelectedPaymentFormId] = useState<string>("");
  /** Definido quando a API encontra cliente existente pelo telefone — aí enviamos só `customer`, sem `customerPayload`. */
  const [resolvedCustomerId, setResolvedCustomerId] = useState<string | null>(null);
  /** Após criar pedido: modal de confirmação antes de ir à página do pedido. */
  const [postedOrderCode, setPostedOrderCode] = useState<string | null>(null);
  /** Retirada na loja (padrão) ou entrega, quando a loja oferece entrega. */
  const [fulfillmentMode, setFulfillmentMode] = useState<"pickup" | "delivery">("pickup");

  const offersDelivery = store?.config?.offersDelivery === true;

  useEffect(() => {
    if (!offersDelivery) {
      setFulfillmentMode("pickup");
    }
  }, [offersDelivery]);

  const activePaymentForms = useMemo(
    () => paymentForms.filter((f) => f.isActive),
    [paymentForms],
  );

  useEffect(() => {
    if (!store?.id) return;
    let cancelled = false;
    setPaymentFormsLoading(true);
    void (async () => {
      try {
        const res = await paymentFormService.findPaymentForms(store.id);
        const list = res.data ?? [];
        if (!cancelled) {
          setPaymentForms(list);
        }
      } catch {
        if (!cancelled) setPaymentForms([]);
      } finally {
        if (!cancelled) setPaymentFormsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [store?.id]);

  useEffect(() => {
    const active = paymentForms.filter((f) => f.isActive);
    if (active.length === 0) {
      setSelectedPaymentFormId("");
      return;
    }
    setSelectedPaymentFormId((prev) =>
      prev && active.some((f) => f.id === prev) ? prev : active[0].id,
    );
  }, [paymentForms]);

  const handlePhoneChange = useCallback((raw: string) => {
    setResolvedCustomerId(null);
    const d = digitsOnly(raw).slice(0, 11);
    setPhoneDigits(d);
    if (phoneIsWhatsapp && d.length === 11 && d[2] === "9") {
      setWhatsappDigits(mobileDigitsToWhatsappDisplayDigits(d));
    }
  }, [phoneIsWhatsapp]);

  const handleWhatsappChange = useCallback((raw: string) => {
    setWhatsappDigits(digitsOnly(raw).slice(0, 10));
  }, []);

  const handlePhoneBlur = useCallback(async () => {
    const d = phoneDigits;
    if (d.length < 10) return;
    try {
      const res = await customerService.findCustomerByPhone(d);
      const c = res.data as { id?: string; name?: string; email?: string; phone?: string; phoneIsWhatsapp?: boolean; whatsapp?: string; zipCode?: string; address?: string; neighborhood?: string; city?: string; state?: string } | null;
      if (!c?.id) {
        setResolvedCustomerId(null);
        return;
      }
      setResolvedCustomerId(c.id);
      setName(c.name || "");
      setEmail(c.email || "");
      setPhoneDigits(normalizePhoneFromApi(c.phone));
      setPhoneIsWhatsapp(c.phoneIsWhatsapp ?? true);
      if (c.phoneIsWhatsapp) {
        const pd = normalizePhoneFromApi(c.phone);
        setWhatsappDigits(
          pd.length === 11 && pd[2] === "9" ? mobileDigitsToWhatsappDisplayDigits(pd) : normalizeWhatsappFromApi(c.whatsapp),
        );
      } else {
        setWhatsappDigits(normalizeWhatsappFromApi(c.whatsapp));
      }
      setCepDigits(digitsOnly(c.zipCode || "").slice(0, 8));
      setStreet(c.address?.split(",")[0]?.trim() || c.address || "");
      setNeighborhood(c.neighborhood || "");
      setCity(c.city || "");
      setStateUf((c.state || "").slice(0, 2).toUpperCase());
      toast.success("Cliente encontrado — dados preenchidos.");
    } catch {
      setResolvedCustomerId(null);
    }
  }, [phoneDigits]);

  const handleCepBlur = useCallback(async () => {
    const cep = cepDigits;
    if (cep.length !== 8) return;
    const data = await fetchViaCep(cep);
    if (!data) {
      toast.error("CEP não encontrado.");
      return;
    }
    setStreet((s) => data.logradouro || s);
    setNeighborhood((n) => data.bairro || n);
    setCity((c) => data.localidade || c);
    if (data.uf) setStateUf(data.uf.slice(0, 2).toUpperCase());
  }, [cepDigits]);

  const onToggleWhatsapp = useCallback((checked: boolean) => {
    setPhoneIsWhatsapp(checked);
    if (checked) {
      const d = phoneDigits;
      if (d.length === 11 && d[2] === "9") {
        setWhatsappDigits(mobileDigitsToWhatsappDisplayDigits(d));
      }
    }
  }, [phoneDigits]);

  /** Não tratar como "carrinho vazio" logo após finalizar pedido — senão desmontamos o Dialog de sucesso. */
  if (items.length === 0 && postedOrderCode === null) {
    return (
      <div className="container py-20 text-center text-muted-foreground">
        Carrinho vazio.
      </div>
    );
  }

  if (!store?.id) {
    return (
      <div className="container py-20 text-center text-muted-foreground">
        Loja indisponível.
      </div>
    );
  }

  const minOrder = Number(store.minimumOrderAmount) || 0;
  const belowMinimum = minOrder > 0 && total < minOrder;
  const deliveryFee = Number(store.deliveryFee ?? 0) || 0;
  const appliedDeliveryFee =
    offersDelivery && fulfillmentMode === "delivery" ? deliveryFee : 0;
  const checkoutGrandTotal = cartHidesAnyPrice
    ? null
    : Number((total + appliedDeliveryFee).toFixed(2));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (belowMinimum) {
      toast.error(`Pedido mínimo: ${formatBRL(minOrder)}`);
      return;
    }

    const phonePayload = phoneToNationalPayload(phoneDigits);
    if (!isValidBrazilPhoneLength(phonePayload)) {
      toast.error("Informe um telefone válido (10 ou 11 dígitos).");
      return;
    }

    let whatsappPayload = "";
    if (phoneIsWhatsapp) {
      const w = whatsappPayloadFromMobileDigits(phonePayload);
      if (!w) {
        toast.error("Para usar o mesmo número no WhatsApp, informe um celular com 11 dígitos (com o 9).");
        return;
      }
      whatsappPayload = w;
    } else {
      const w10 = digitsOnly(whatsappDigits).slice(0, 10);
      if (!isValidWhatsappTenDigits(w10)) {
        toast.error("WhatsApp inválido: use (DD) XXXX-XXXX — 8 dígitos após o DDD (sem o 9 do celular).");
        return;
      }
      whatsappPayload = whatsappPayloadFromTenDigits(w10) ?? "";
    }

    const cepPayloadRaw = digitsOnly(cepDigits).slice(0, 8);
    if (fulfillmentMode === "delivery") {
      if (cepPayloadRaw.length !== 8) {
        toast.error("Informe um CEP válido (8 dígitos) para entrega.");
        return;
      }
    }
    const cepPayload = fulfillmentMode === "delivery" ? cepPayloadRaw : cepPayloadRaw.length === 8 ? cepPayloadRaw : "00000000";

    const addressLine =
      fulfillmentMode === "pickup" && !street.trim()
        ? "Retirada na loja"
        : [street.trim(), number.trim()].filter(Boolean).join(", ");

    if (fulfillmentMode === "delivery") {
      if (!street.trim() || !number.trim() || !neighborhood.trim() || !city.trim() || !stateUf.trim().slice(0, 2)) {
        toast.error("Preencha o endereço completo para entrega.");
        return;
      }
    }

    if (activePaymentForms.length > 0 && !selectedPaymentFormId) {
      toast.error("Selecione uma forma de pagamento.");
      return;
    }

    const customerPayload: Partial<CreateCustomerDto> = {
      name: name.trim(),
      email: email.trim(),
      phone: phonePayload,
      phoneIsWhatsapp,
      whatsapp: whatsappPayload,
      zipCode: cepPayload,
      address: addressLine,
      neighborhood: neighborhood.trim(),
      city: city.trim(),
      state: stateUf.trim().slice(0, 2).toUpperCase(),
      isActive: true,
      status: "in_days",
      isDefault: false,
    };

    const baseOrder = {
      channel: OrderChannel.ONLINE,
      status: OrderStatus.PENDING,
      discount: 0,
      discountType: "percentage" as const,
      fulfillment:
        fulfillmentMode === "delivery" ? OrderFulfillment.DELIVERY : OrderFulfillment.PICKUP,
      items: items.map((it) => ({
        product: it.productId,
        variant: it.variantId,
        quantity: it.quantity,
      })),
    };

    const body = resolvedCustomerId
      ? { ...baseOrder, customer: resolvedCustomerId }
      : { ...baseOrder, customerPayload };

    setSubmitting(true);
    try {
      const res = await orderService.createOrder(store.id, body);
      const order = res.data;
      const code = order?.code;
      if (!code) {
        toast.error("Pedido criado, mas código não retornado.");
        return;
      }

      const paymentLabel =
        activePaymentForms.find((f) => f.id === selectedPaymentFormId)?.name?.trim() ||
        "A combinar";

      const resolvedDelivery = Number(order?.deliveryFee ?? appliedDeliveryFee) || 0;
      const resolvedTotal =
        order?.total != null ? Number(order.total) : Number((total + appliedDeliveryFee).toFixed(2));

      const platformNotifyText = buildNovoPedidoWhatsappMessage({
        orderCode: code,
        storeName: tenant.name,
        customerName: name.trim(),
        customerPhoneDisplay: formatPhoneDisplay(phonePayload),
        customerWhatsappDisplay: phoneIsWhatsapp
          ? formatPhoneDisplay(phonePayload)
          : formatWhatsappDisplay(whatsappDigits),
        paymentLabel,
        fulfillment: fulfillmentMode === "delivery" ? "delivery" : "pickup",
        addressParts: {
          line: addressLine,
          neighborhood: neighborhood.trim(),
          city: city.trim(),
          state: stateUf.trim(),
          cep: formatCepDisplay(cepPayload),
        },
        items: items.map((it) => ({
          name: it.name,
          variantLabel: it.variantName ?? "—",
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          showPriceInCatalog: it.showPriceInCatalog,
        })),
        deliveryFeeBrl: resolvedDelivery,
        orderTotalBrl: resolvedTotal,
        cartHidesAnyPrice: cartHidesAnyPrice,
      });

      void notifyStoreNewOnlineOrder({
        storeEvolutionInstanceId: store.config?.evolutionInstanceId,
        storeEvolutionStatus: store.config?.evolutionInstanceStatus,
        storeWhatsappRaw: store.whatsAppNumber,
        phoneIsWhatsapp,
        text: platformNotifyText,
      });

      clear();
      setPostedOrderCode(code);
    } catch (err: unknown) {
      toast.error(getUserFacingApiMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const dismissOrderPostedModal = (open: boolean) => {
    if (open) return;
    const code = postedOrderCode;
    setPostedOrderCode(null);
    if (code) {
      navigate(`/loja/${tenant.slug}/pedido/${code}`);
    }
  };

  const goToPostedOrder = () => {
    if (!postedOrderCode) return;
    const code = postedOrderCode;
    setPostedOrderCode(null);
    navigate(`/loja/${tenant.slug}/pedido/${code}`);
  };

  return (
    <div className="container py-8 max-w-5xl">
      <h1 className="font-sans text-3xl sm:text-4xl font-bold tracking-tight mb-6">Checkout</h1>
      <form onSubmit={submit} className="grid lg:grid-cols-[1fr,360px] gap-6">
        <div className="space-y-5">
          <section className="rounded-bento border border-border/60 bg-card p-5 space-y-4 shadow-card">
            <h3 className="font-semibold">Contato</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="co-name">Nome completo</Label>
                <Input id="co-name" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="co-phone">Celular</Label>
                <Input
                  id="co-phone"
                  required
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="(00) 0 0000-0000"
                  value={formatPhoneDisplay(phoneDigits)}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  onBlur={handlePhoneBlur}
                />
              </div>
              <div className="flex items-end gap-2 pb-1">
                <Checkbox
                  id="co-wa-same"
                  checked={phoneIsWhatsapp}
                  onCheckedChange={(v) => onToggleWhatsapp(v === true)}
                />
                <Label htmlFor="co-wa-same" className="text-sm font-normal cursor-pointer">
                  Este número também é WhatsApp
                </Label>
              </div>
              {!phoneIsWhatsapp && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="co-wa">WhatsApp</Label>
                  <Input
                    id="co-wa"
                    required={!phoneIsWhatsapp}
                    inputMode="numeric"
                    placeholder="(00) 0000-0000"
                    value={formatWhatsappDisplay(whatsappDigits)}
                    onChange={(e) => handleWhatsappChange(e.target.value)}
                  />
                </div>
              )}
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="co-email">E-mail</Label>
                <Input id="co-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
          </section>
          {offersDelivery && (
            <section className="rounded-bento border border-border/60 bg-card p-5 space-y-3 shadow-card">
              <h3 className="font-semibold">Retirada ou entrega</h3>
              <p className="text-sm text-muted-foreground">
                Retirada na loja não tem taxa de entrega. Com entrega, aplicamos o valor configurado pela loja.
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                <label
                  className={`flex items-start gap-2.5 rounded-md border p-3 cursor-pointer has-[:checked]:border-foreground has-[:checked]:bg-secondary/50 ${
                    fulfillmentMode === "pickup" ? "border-foreground bg-secondary/50" : "border-border bg-background"
                  }`}
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    className="accent-foreground mt-0.5"
                    checked={fulfillmentMode === "pickup"}
                    onChange={() => setFulfillmentMode("pickup")}
                  />
                  <span className="text-sm">
                    <span className="font-medium block">Retirada na loja</span>
                    <span className="text-muted-foreground text-xs">Sem taxa de entrega</span>
                  </span>
                </label>
                <label
                  className={`flex items-start gap-2.5 rounded-md border p-3 cursor-pointer has-[:checked]:border-foreground has-[:checked]:bg-secondary/50 ${
                    fulfillmentMode === "delivery" ? "border-foreground bg-secondary/50" : "border-border bg-background"
                  }`}
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    className="accent-foreground mt-0.5"
                    checked={fulfillmentMode === "delivery"}
                    onChange={() => setFulfillmentMode("delivery")}
                  />
                  <span className="text-sm">
                    <span className="font-medium block">Entrega</span>
                    <span className="text-muted-foreground text-xs">
                      {deliveryFee > 0 ? `Taxa: ${formatBRL(deliveryFee)}` : "Sem taxa configurada"}
                    </span>
                  </span>
                </label>
              </div>
            </section>
          )}
          <section className="rounded-bento border border-border/60 bg-card p-5 space-y-4 shadow-card">
            <h3 className="font-semibold">{fulfillmentMode === "delivery" ? "Endereço de entrega" : "Endereço (opcional na retirada)"}</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="co-cep">CEP</Label>
                <Input
                  id="co-cep"
                  required={fulfillmentMode === "delivery"}
                  inputMode="numeric"
                  placeholder="00000-000"
                  value={formatCepDisplay(cepDigits)}
                  onChange={(e) => setCepDigits(digitsOnly(e.target.value).slice(0, 8))}
                  onBlur={handleCepBlur}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="co-street">Endereço</Label>
                <Input id="co-street" required={fulfillmentMode === "delivery"} value={street} onChange={(e) => setStreet(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="co-num">Número</Label>
                <Input id="co-num" required={fulfillmentMode === "delivery"} value={number} onChange={(e) => setNumber(e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="co-neigh">Bairro</Label>
                <Input id="co-neigh" required={fulfillmentMode === "delivery"} value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="co-city">Cidade</Label>
                <Input id="co-city" required={fulfillmentMode === "delivery"} value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="co-uf">UF</Label>
                <Input
                  id="co-uf"
                  required={fulfillmentMode === "delivery"}
                  maxLength={2}
                  placeholder="SP"
                  value={stateUf}
                  onChange={(e) => setStateUf(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2))}
                />
              </div>
            </div>
          </section>
          <section className="rounded-bento border border-border/60 bg-card p-5 space-y-3 shadow-card">
            <h3 className="font-semibold">Pagamento</h3>
            {paymentFormsLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Carregando formas de pagamento…
              </div>
            ) : activePaymentForms.length === 0 ? (
              <p className="text-sm text-muted-foreground leading-relaxed">
                Esta loja ainda não cadastrou formas de pagamento no painel. Você pode finalizar o pedido e combinar o pagamento diretamente com a loja (ex.: WhatsApp).
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                {activePaymentForms.map((f) => (
                  <label
                    key={f.id}
                    className="flex items-start gap-2.5 rounded-md border border-border bg-background p-3 cursor-pointer hover:border-foreground/40 has-[:checked]:border-foreground has-[:checked]:bg-secondary/50"
                  >
                    <input
                      type="radio"
                      name="paymentForm"
                      className="accent-foreground mt-0.5"
                      checked={selectedPaymentFormId === f.id}
                      onChange={() => setSelectedPaymentFormId(f.id)}
                      required={activePaymentForms.length > 0}
                    />
                    <span className="min-w-0">
                      <span className="text-sm font-medium block leading-snug">{f.name}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              A forma escolhida entra na mensagem para a loja no WhatsApp após finalizar (não é enviada ao servidor como dados do pedido).
            </p>
          </section>
        </div>

        <aside className="rounded-bento border border-border/60 bg-card p-5 space-y-4 h-fit lg:sticky lg:top-20 shadow-card">
          <h3 className="font-semibold">Resumo</h3>
          <ul className="space-y-2 text-sm max-h-48 overflow-y-auto">
            {items.map((it) => (
              <li key={`${it.productId}-${it.variantId ?? ""}`} className="flex justify-between gap-3">
                <span className="truncate">{it.name} × {it.quantity}</span>
                <span className="shrink-0">{formatCatalogLineTotal(it.unitPrice, it.quantity, it.showPriceInCatalog)}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-border space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className={cartHidesAnyPrice ? "" : "tabular-nums"}>{cartHidesAnyPrice ? CATALOG_PRICE_ON_REQUEST : formatBRL(total)}</span></div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Entrega</span>
              <span className={cartHidesAnyPrice ? "text-muted-foreground" : appliedDeliveryFee > 0 ? "tabular-nums font-medium" : "text-muted-foreground"}>
                {cartHidesAnyPrice ? "—" : appliedDeliveryFee > 0 ? formatBRL(appliedDeliveryFee) : "Grátis"}
              </span>
            </div>
          </div>
          <div className="pt-3 border-t border-border flex justify-between font-semibold">
            <span>Total</span>
            <span className={cartHidesAnyPrice ? "" : "tabular-nums"}>
              {cartHidesAnyPrice ? CATALOG_PRICE_ON_REQUEST : checkoutGrandTotal != null ? formatBRL(checkoutGrandTotal) : formatBRL(total)}
            </span>
          </div>
          {belowMinimum && (
            <p className="text-sm text-destructive">
              Pedido mínimo da loja: {formatBRL(minOrder)}.
            </p>
          )}
          <Button type="submit" className="w-full h-11 gap-2" disabled={submitting || belowMinimum || paymentFormsLoading}>
            <Lock className="h-3.5 w-3.5" /> {submitting ? "Processando…" : "Finalizar pedido"}
          </Button>
          <p className="text-[11px] text-muted-foreground text-center">
            Ao finalizar, seu pedido é registrado e a loja ({tenant.name}) recebe a notificação.
          </p>
        </aside>
      </form>

      <Dialog open={postedOrderCode !== null} onOpenChange={dismissOrderPostedModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pedido enviado</DialogTitle>
            <DialogDescription asChild>
              <div className="text-left space-y-2 pt-1">
                <p className="text-sm text-foreground/90">
                  Recebemos seu pedido{postedOrderCode ? ` (#${postedOrderCode})` : ""}.
                </p>
                <p className="text-sm text-muted-foreground">
                  Em breve a loja entrará em contato com você para combinar os detalhes.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-end gap-2">
            <Button type="button" onClick={goToPostedOrder}>
              Ver meu pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
