import { evolutionMessageService } from "@/service/evolution";
import { digitsOnly } from "@/lib/brazil-contact";
import { CATALOG_PRICE_ON_REQUEST, formatBRL, formatCatalogLineTotal } from "@/lib/format";

/** Instância Evolution da plataforma (ex.: VITE_SUPPORT_EVOLUTION_INSTANCE_ID=Areia). */
export function getPlatformEvolutionInstanceId(): string | null {
  const id = import.meta.env.VITE_SUPPORT_EVOLUTION_INSTANCE_ID?.trim();
  return id?.length ? id : null;
}

/**
 * Notifica o WhatsApp configurado para pedidos (`VITE_ORDER_WHATSAPP_NUMBER`) usando a Evolution da plataforma.
 * Retorna false se não houver instância/número ou se o envio falhar.
 */
export async function sendStoreOrderViaPlatformEvolution(
  destinationNumber: string | null | undefined,
  text: string,
): Promise<boolean> {
  const instanceId = getPlatformEvolutionInstanceId();
  const number = digitsOnly(destinationNumber ?? "");
  if (!instanceId || !number) return false;
  try {
    await evolutionMessageService.sendText(instanceId, { number, text });
    return true;
  } catch (e) {
    console.error("storefront-order-platform-notify:", e);
    return false;
  }
}

export type StorefrontOrderFulfillment = "pickup" | "delivery";

export function buildNovoPedidoWhatsappMessage(params: {
  orderCode: string;
  storeName: string;
  customerName: string;
  customerPhoneDisplay: string;
  customerWhatsappDisplay?: string;
  paymentLabel: string;
  fulfillment: StorefrontOrderFulfillment;
  addressParts: { line: string; neighborhood: string; city: string; state: string; cep: string };
  items: Array<{
    name: string;
    variantLabel: string;
    quantity: number;
    unitPrice: number;
    showPriceInCatalog: boolean | undefined;
  }>;
  deliveryFeeBrl: number;
  orderTotalBrl: number;
  cartHidesAnyPrice: boolean;
}): string {
  const sep = "---------------------";
  const lines: string[] = [sep, "*Novo Pedido*", sep, ""];

  for (const it of params.items) {
    lines.push(`*${it.name}*`);
    lines.push(`*Tipo:* ${it.variantLabel.trim() || "—"}`);
    lines.push(`*Quantidade:* ${it.quantity}`);
    lines.push(`*Valor:* ${formatCatalogLineTotal(it.unitPrice, it.quantity, it.showPriceInCatalog)}`);
    lines.push("");
  }

  const taxaEntrega =
    params.fulfillment === "delivery" ? formatBRL(params.deliveryFeeBrl) : "R$ 0,00";
  lines.push(`*Taxa de Entrega:* ${taxaEntrega}`);
  lines.push(
    `*Valor total:* ${params.cartHidesAnyPrice ? CATALOG_PRICE_ON_REQUEST : formatBRL(params.orderTotalBrl)}`,
  );
  lines.push(`*Pagamento:* ${params.paymentLabel}`);
  lines.push("");
  lines.push("*Endereço para entrega:*");
  if (params.fulfillment === "pickup") {
    lines.push("Retirada");
  } else {
    const { line, neighborhood, city, state, cep } = params.addressParts;
    const parts = [line, neighborhood, city, state ? state.toUpperCase() : "", cep].filter((x) => x?.trim());
    lines.push(parts.length ? parts.join(", ") : "—");
  }
  lines.push("");
  lines.push(`*Cliente:* ${params.customerName}`);
  lines.push(`*Telefone:* ${params.customerPhoneDisplay}`);
  if (params.customerWhatsappDisplay?.trim()) {
    lines.push(`*WhatsApp:* ${params.customerWhatsappDisplay.trim()}`);
  }
  return lines.join("\n");
}

/** Envia o resumo do pedido online para o número em `VITE_ORDER_WHATSAPP_NUMBER` via Evolution da plataforma. */
export async function notifyStoreNewOnlineOrder(text: string): Promise<void> {
  const dest = import.meta.env.VITE_ORDER_WHATSAPP_NUMBER?.trim() || "";
  await sendStoreOrderViaPlatformEvolution(dest, text);
}
