import type { Order } from "@/types/order";
import { formatBRL, orderStatusLabel } from "@/lib/format";

export function buildOrderConfirmationMessage(order: Order, storeName: string): string {
  const lines: string[] = [];
  lines.push(`*${storeName}*`);
  lines.push(`Olá ${order.customer?.name ?? "cliente"}, seu pedido foi confirmado! ✅`);
  lines.push("");
  lines.push(`*Pedido:* #${order.code}`);
  lines.push(`*Status:* ${orderStatusLabel[order.status] ?? order.status}`);
  if (order.items?.length) {
    lines.push("");
    lines.push("*Itens:*");
    order.items.slice(0, 8).forEach((it) => {
      const name = it.product?.name ?? "Item";
      const variant = it.variant?.name ? ` (${it.variant.name})` : "";
      lines.push(`• ${it.quantity}x ${name}${variant}`);
    });
    if (order.items.length > 8) lines.push(`… e mais ${order.items.length - 8} itens`);
  }
  lines.push("");
  lines.push(`*Total:* ${formatBRL(order.total ?? 0)}`);
  lines.push("");
  lines.push("Obrigado pela preferência! 🙌");
  return lines.join("\n");
}
