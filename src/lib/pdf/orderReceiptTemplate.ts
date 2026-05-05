import type { Order } from "@/types/order";
import { formatBRL, orderStatusLabel } from "@/lib/format";
import { OrderChannel } from "@/types/order";
import { escapeHtml } from "./escape";

const channelLabel: Record<OrderChannel, string> = {
  [OrderChannel.ONLINE]: "Online",
  [OrderChannel.PDV]: "PDV",
};

function formatWhen(iso: string | Date | undefined): string {
  if (!iso) return "—";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildOrderReceiptHtml(order: Order, storeName: string): string {
  const name = escapeHtml(storeName);
  const code = escapeHtml(order.code ?? "");
  const customer = escapeHtml(order.customer?.name ?? "—");
  const phone = escapeHtml(order.customer?.phone ?? "—");
  const email = order.customer?.email ? escapeHtml(order.customer.email) : null;
  const status = escapeHtml(orderStatusLabel[order.status] ?? order.status);
  const channel = escapeHtml(channelLabel[order.channel] ?? order.channel);
  const created = formatWhen(order.createdAt);
  const rows =
    order.items?.map((item) => {
      const label = item.variant
        ? `${item.product?.name ?? "Produto"} · ${item.variant.name}`
        : item.product?.name ?? "Produto";
      return `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(label)}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatBRL(item.unitPrice)}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatBRL(item.unitPrice * item.quantity)}</td>
        </tr>`;
    }).join("") ?? "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Nota de pedido ${code}</title>
</head>
<body style="font-family:system-ui,Segoe UI,sans-serif;font-size:13px;color:#111827;line-height:1.45;">
  <div style="max-width:720px;margin:0 auto;">
    <h1 style="font-size:18px;margin:0 0 4px;">${name}</h1>
    <p style="margin:0;color:#6b7280;font-size:12px;">Nota de pedido</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
      <tr><td style="padding:4px 0;color:#6b7280;width:120px;">Pedido</td><td style="padding:4px 0;font-weight:600;">${code}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Data</td><td style="padding:4px 0;">${escapeHtml(created)}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Status</td><td style="padding:4px 0;">${status}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Canal</td><td style="padding:4px 0;">${channel}</td></tr>
    </table>
    <p style="margin:0 0 8px;font-weight:600;">Cliente</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
      <tr><td style="padding:4px 0;color:#6b7280;width:120px;">Nome</td><td style="padding:4px 0;">${customer}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Telefone</td><td style="padding:4px 0;">${phone}</td></tr>
      ${email ? `<tr><td style="padding:4px 0;color:#6b7280;">E-mail</td><td style="padding:4px 0;">${email}</td></tr>` : ""}
    </table>
    <p style="margin:0 0 8px;font-weight:600;">Itens</p>
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="background:#f9fafb;">
          <th style="text-align:left;padding:8px;border-bottom:1px solid #e5e7eb;">Produto</th>
          <th style="text-align:center;padding:8px;border-bottom:1px solid #e5e7eb;width:56px;">Qtd</th>
          <th style="text-align:right;padding:8px;border-bottom:1px solid #e5e7eb;width:90px;">Unit.</th>
          <th style="text-align:right;padding:8px;border-bottom:1px solid #e5e7eb;width:90px;">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <table style="width:100%;margin-top:16px;">
      <tr>
        <td style="text-align:right;padding:6px 0;color:#6b7280;">Subtotal</td>
        <td style="text-align:right;padding:6px 0;width:120px;">${formatBRL(order.subtotal ?? 0)}</td>
      </tr>
      <tr>
        <td style="text-align:right;padding:6px 0;color:#6b7280;">Desconto${
          order.discountType === "percentage" ? " (%)" : ""
        }</td>
        <td style="text-align:right;padding:6px 0;">${
          order.discountType === "percentage"
            ? escapeHtml(String(order.discount ?? 0)) + "%"
            : "-" + formatBRL(order.discount ?? 0)
        }</td>
      </tr>
      <tr>
        <td style="text-align:right;padding:10px 0;font-size:15px;font-weight:700;">Total</td>
        <td style="text-align:right;padding:10px 0;font-size:15px;font-weight:700;">${formatBRL(order.total ?? 0)}</td>
      </tr>
    </table>
    <p style="margin-top:24px;font-size:11px;color:#9ca3af;">Documento gerado para envio ao cliente. Valores conforme sistema na data de emissão.</p>
  </div>
</body>
</html>`;
}
