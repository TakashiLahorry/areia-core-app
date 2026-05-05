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
          <td style="padding:10px 8px;font-size:13px;border-bottom:1px solid #e5e7eb;">${escapeHtml(label)}</td>
          <td style="padding:10px 8px;font-size:13px;text-align:center;border-bottom:1px solid #e5e7eb;">${item.quantity}</td>
          <td style="padding:10px 8px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;">${formatBRL(item.unitPrice)}</td>
          <td style="padding:10px 8px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;">${formatBRL(item.unitPrice * item.quantity)}</td>
        </tr>`;
    }).join("") ?? "";
  const itemRows =
    rows ||
    `<tr><td colspan="4" style="text-align:center;color:#64748b;padding:16px 8px;">Nenhum item registrado.</td></tr>`;
  const platformLogo = "/logo.png";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;padding:22px;background:#eef1f5;font-family:Arial,'Segoe UI',sans-serif;color:#111827;">
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:900px;margin:0 auto;border:1px solid #dfe4ea;border-radius:14px;background:#ffffff;box-shadow:0 2px 14px rgba(15,23,42,0.06);">
    <tr>
      <td style="padding:18px 20px 16px 20px;border-bottom:1px solid #e5e7eb;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;">
          <tr>
            <td style="vertical-align:top;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-right:12px;vertical-align:middle;">
                    <img src="${platformLogo}" alt="Logo plataforma" style="width:38px;height:38px;border-radius:999px;display:block;background:#eef2ff;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:23px;font-weight:700;line-height:1.2;color:#0f172a;">${name}</div>
                  </td>
                </tr>
              </table>
              <div style="font-size:12px;color:#64748b;margin-top:8px;">Pedido de venda - documento auxiliar para conferencia</div>
            </td>
            <td style="vertical-align:top;text-align:right;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin-left:auto;border:1px solid #d7dee8;border-radius:10px;min-width:280px;">
                <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;">Pedido:</td><td style="padding:8px 12px;font-size:13px;font-weight:700;text-align:right;">${code || "—"}</td></tr>
                <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;">Emissao:</td><td style="padding:8px 12px;font-size:13px;font-weight:700;text-align:right;">${escapeHtml(created)}</td></tr>
                <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;">Status:</td><td style="padding:8px 12px;font-size:13px;font-weight:700;text-align:right;color:#166534;">${status}</td></tr>
                <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;">Canal:</td><td style="padding:8px 12px;font-size:13px;font-weight:700;text-align:right;">${channel}</td></tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 20px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-bottom:16px;">
          <tr>
            <td style="width:50%;vertical-align:top;padding-right:7px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e1e7ef;border-radius:10px;">
                <tr><td style="padding:10px 12px;font-size:11px;color:#166534;font-weight:700;text-transform:uppercase;border-bottom:1px solid #e5e7eb;background:#f8fbf9;">Cliente</td></tr>
                <tr><td style="padding:10px 12px;font-size:13px;"><strong>Nome:</strong> ${customer}</td></tr>
                <tr><td style="padding:10px 12px;font-size:13px;"><strong>Telefone:</strong> ${phone}</td></tr>
                <tr><td style="padding:10px 12px;font-size:13px;"><strong>E-mail:</strong> ${email ?? "—"}</td></tr>
              </table>
            </td>
            <td style="width:50%;vertical-align:top;padding-left:7px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e1e7ef;border-radius:10px;">
                <tr><td style="padding:10px 12px;font-size:11px;color:#166534;font-weight:700;text-transform:uppercase;border-bottom:1px solid #e5e7eb;background:#f8fbf9;">Resumo financeiro</td></tr>
                <tr><td style="padding:10px 12px;font-size:13px;"><strong>Itens:</strong> ${order.items?.length ?? 0}</td></tr>
                <tr><td style="padding:10px 12px;font-size:13px;"><strong>Subtotal:</strong> ${formatBRL(order.subtotal ?? 0)}</td></tr>
                <tr><td style="padding:10px 12px;font-size:13px;"><strong>Desconto:</strong> ${
                  order.discountType === "percentage"
                    ? escapeHtml(String(order.discount ?? 0)) + "%"
                    : "-" + formatBRL(order.discount ?? 0)
                }</td></tr>
                <tr><td style="padding:12px;font-size:14px;color:#065f46;background:#f1f9f3;border-top:1px solid #e5e7eb;"><strong>Total final:</strong> ${formatBRL(order.total ?? 0)}</td></tr>
              </table>
            </td>
          </tr>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:separate;border-spacing:0;border:1px solid #dce3eb;border-radius:10px;overflow:hidden;">
          <thead>
            <tr style="background:#0b6b3a;">
              <th style="text-align:left;padding:11px 10px;font-size:12px;color:#ffffff;">Produto / Variante</th>
              <th style="text-align:center;padding:11px 10px;font-size:12px;color:#ffffff;width:70px;">Qtd</th>
              <th style="text-align:right;padding:11px 10px;font-size:12px;color:#ffffff;width:130px;">Unitario</th>
              <th style="text-align:right;padding:11px 10px;font-size:12px;color:#ffffff;width:130px;">Total</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:410px;margin:16px 0 0 auto;border:1px solid #dce3eb;border-collapse:collapse;border-radius:10px;overflow:hidden;">
          <tr><td style="padding:11px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;">Subtotal</td><td style="padding:11px 12px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;"><strong>${formatBRL(order.subtotal ?? 0)}</strong></td></tr>
          <tr><td style="padding:11px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;">Desconto</td><td style="padding:11px 12px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;"><strong>${
            order.discountType === "percentage"
              ? escapeHtml(String(order.discount ?? 0)) + "%"
              : "-" + formatBRL(order.discount ?? 0)
          }</strong></td></tr>
          <tr style="background:#edf8f1;"><td style="padding:12px;font-size:15px;color:#065f46;"><strong>Valor total do pedido</strong></td><td style="padding:12px;font-size:15px;text-align:right;color:#065f46;"><strong>${formatBRL(order.total ?? 0)}</strong></td></tr>
        </table>

        <div style="margin-top:16px;padding:11px 12px;font-size:12px;color:#475569;border:1px solid #d9e1ee;background:#f4f7fc;border-radius:8px;">
          Este documento apresenta os itens, valores e condicoes do pedido para conferencia. Nao substitui documento fiscal.
        </div>
        <div style="margin-top:14px;text-align:center;color:#94a3b8;font-size:10px;">
          <img src="${platformLogo}" alt="Logo plataforma" style="width:16px;height:16px;vertical-align:middle;opacity:0.65;margin-right:6px;border-radius:999px;" />
          Gerado pela plataforma
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
