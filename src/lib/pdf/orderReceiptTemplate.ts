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
          <td>${escapeHtml(label)}</td>
          <td class="qty">${item.quantity}</td>
          <td class="num">${formatBRL(item.unitPrice)}</td>
          <td class="num">${formatBRL(item.unitPrice * item.quantity)}</td>
        </tr>`;
    }).join("") ?? "";
  const itemRows =
    rows ||
    `<tr><td colspan="4" style="text-align:center;color:#64748b;padding:16px 8px;">Nenhum item registrado.</td></tr>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Nota de pedido ${code}</title>
  <style>
    :root {
      --bg: #f3f5f8;
      --text: #15181f;
      --muted: #6c7484;
      --line: #e7ebf2;
      --panel: #ffffff;
      --head: #111827;
      --accent: #2563eb;
      --accent-soft: #eaf2ff;
      --ok: #0f766e;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: var(--bg);
      color: var(--text);
      font-family: "Inter", "Segoe UI", Arial, sans-serif;
      line-height: 1.35;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }
    .sheet {
      max-width: 880px;
      margin: 0 auto;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }
    .header {
      padding: 22px 24px;
      border-bottom: 1px solid var(--line);
      background: linear-gradient(145deg, #ffffff 0%, #f4f8ff 100%);
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 16px;
      align-items: center;
    }
    .brand { font-size: 23px; font-weight: 800; letter-spacing: -0.02em; color: var(--head); }
    .sub { font-size: 12px; color: var(--muted); margin-top: 6px; }
    .badge {
      border: 1px solid var(--line);
      background: #fff;
      border-radius: 12px;
      padding: 10px 12px;
      min-width: 270px;
    }
    .badge-row { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; margin: 5px 0; }
    .badge-row b { color: var(--head); }
    .content { padding: 20px 24px 22px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-bottom: 14px;
    }
    .card {
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px;
      background: #fff;
    }
    .card h3 {
      margin: 0 0 8px;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }
    .kv { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; padding: 4px 0; }
    .kv span:last-child { font-weight: 600; color: var(--head); text-align: right; }
    table { width: 100%; border-collapse: collapse; }
    thead th {
      text-align: left;
      font-size: 11px;
      color: var(--muted);
      letter-spacing: 0.04em;
      text-transform: uppercase;
      border-bottom: 1px solid var(--line);
      padding: 11px 8px;
      background: #fbfcff;
    }
    tbody td {
      font-size: 12px;
      border-bottom: 1px solid var(--line);
      padding: 10px 8px;
      vertical-align: top;
    }
    tbody tr:nth-child(even) td { background: #fcfdff; }
    .num { text-align: right; white-space: nowrap; }
    .qty { text-align: center; }
    .totals {
      margin-top: 12px;
      margin-left: auto;
      width: 340px;
      border: 1px solid var(--line);
      border-radius: 12px;
      overflow: hidden;
    }
    .totals .row { display: flex; justify-content: space-between; padding: 9px 12px; font-size: 12px; border-bottom: 1px solid var(--line); }
    .totals .row:last-child { border-bottom: 0; }
    .totals .row strong { color: var(--head); }
    .totals .grand {
      background: var(--accent-soft);
      font-size: 15px;
      font-weight: 700;
      padding: 11px 12px;
    }
    .foot {
      margin-top: 14px;
      border-radius: 12px;
      background: #f7fafc;
      border: 1px dashed #d6deea;
      color: #52607a;
      font-size: 11px;
      padding: 10px 12px;
      text-align: left;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">${name}</div>
        <div class="sub">Pedido de venda - documento auxiliar para conferência</div>
      </div>
      <div class="badge">
        <div class="badge-row"><span>Pedido</span><b>${code || "—"}</b></div>
        <div class="badge-row"><span>Emissão</span><b>${escapeHtml(created)}</b></div>
        <div class="badge-row"><span>Status</span><b>${status}</b></div>
        <div class="badge-row"><span>Canal</span><b>${channel}</b></div>
      </div>
    </div>

    <div class="content">
      <div class="grid">
        <div class="card">
          <h3>Cliente</h3>
          <div class="kv"><span>Nome</span><span>${customer}</span></div>
          <div class="kv"><span>Telefone</span><span>${phone}</span></div>
          <div class="kv"><span>E-mail</span><span>${email ?? "—"}</span></div>
        </div>
        <div class="card">
          <h3>Resumo</h3>
          <div class="kv"><span>Itens</span><span>${order.items?.length ?? 0}</span></div>
          <div class="kv"><span>Subtotal</span><span>${formatBRL(order.subtotal ?? 0)}</span></div>
          <div class="kv"><span>Desconto</span><span>${
            order.discountType === "percentage"
              ? escapeHtml(String(order.discount ?? 0)) + "%"
              : "-" + formatBRL(order.discount ?? 0)
          }</span></div>
          <div class="kv"><span style="color:var(--ok);font-weight:700;">Total final</span><span style="color:var(--ok);font-weight:700;">${formatBRL(order.total ?? 0)}</span></div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Produto / Variante</th>
            <th style="width:72px;text-align:center;">Qtd</th>
            <th style="width:120px;text-align:right;">Unitário</th>
            <th style="width:130px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <div class="totals">
        <div class="row"><span>Subtotal</span><strong>${formatBRL(order.subtotal ?? 0)}</strong></div>
        <div class="row"><span>Desconto${order.discountType === "percentage" ? " (%)" : ""}</span><strong>${
          order.discountType === "percentage"
            ? escapeHtml(String(order.discount ?? 0)) + "%"
            : "-" + formatBRL(order.discount ?? 0)
        }</strong></div>
        <div class="row grand"><span>Valor total do pedido</span><span>${formatBRL(order.total ?? 0)}</span></div>
      </div>

      <div class="foot">
        Este documento apresenta os itens, valores e condições do pedido para conferência. Nao substitui documento fiscal.
      </div>
    </div>
  </div>
</body>
</html>`;
}
