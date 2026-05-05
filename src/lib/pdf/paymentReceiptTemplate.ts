import { escapeHtml } from "./escape";
import { formatBRL } from "@/lib/format";

export interface PaymentReceiptLine {
  label: string;
  amount: number;
}

export interface PaymentReceiptInput {
  storeName: string;
  orderCode: string;
  customerName: string;
  /** Total a receber (após desconto) */
  finalAmount: number;
  /** Valor total das linhas */
  totalReceived: number;
  lines: PaymentReceiptLine[];
  discountAmount: number;
  /** Documento emitido antes do registro no sistema */
  isPreview?: boolean;
}

export function buildPaymentReceiptHtml(input: PaymentReceiptInput): string {
  const name = escapeHtml(input.storeName);
  const code = escapeHtml(input.orderCode);
  const cust = escapeHtml(input.customerName);
  const rows = input.lines
    .map(
      (l) => `
      <tr>
        <td>${escapeHtml(l.label)}</td>
        <td class="num">${formatBRL(l.amount)}</td>
      </tr>`,
    )
    .join("");
  const lineRows =
    rows ||
    `<tr><td colspan="2" style="text-align:center;color:#64748b;padding:12px 0;">Nenhuma linha de recebimento informada.</td></tr>`;
  const preview = input.isPreview
    ? `<p class="preview">PREVIEW — confira os valores antes de registrar o recebimento no sistema.</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Comprovante ${code}</title>
  <style>
    :root {
      --bg: #f3f6fb;
      --text: #111827;
      --muted: #667085;
      --line: #e5eaf3;
      --panel: #ffffff;
      --accent: #155eef;
      --accent-soft: #edf3ff;
      --ok: #027a48;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 26px;
      background: var(--bg);
      color: var(--text);
      font-family: "Inter", "Segoe UI", Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }
    .ticket {
      max-width: 560px;
      margin: 0 auto;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 18px;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
      overflow: hidden;
    }
    .top {
      padding: 20px 20px 14px;
      border-bottom: 1px solid var(--line);
      background: linear-gradient(150deg, #fff 0%, #f7faff 100%);
      text-align: center;
    }
    .store { margin: 0; font-size: 22px; line-height: 1; font-weight: 800; letter-spacing: -0.02em; }
    .title { margin: 6px 0 0; font-size: 12px; color: var(--muted); }
    .inner { padding: 16px 20px 18px; }
    .preview {
      margin: 0 0 10px;
      padding: 9px 10px;
      border: 1px dashed #d97706;
      border-radius: 10px;
      background: #fff7ed;
      color: #b45309;
      font-size: 11px;
      font-weight: 600;
    }
    .meta {
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 10px;
      margin-bottom: 12px;
      background: #fcfdff;
    }
    .kv { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; margin: 2px 0; }
    .kv strong { color: #0f172a; }
    .section-title {
      margin: 14px 0 8px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      font-weight: 700;
    }
    table { width: 100%; border-collapse: collapse; }
    thead th {
      text-align: left;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      border-bottom: 1px solid var(--line);
      padding: 8px 0;
    }
    tbody td {
      font-size: 13px;
      padding: 9px 0;
      border-bottom: 1px dashed #d8e0ed;
    }
    tbody tr:last-child td { border-bottom: 0; }
    .num { text-align: right; font-weight: 600; white-space: nowrap; }
    .totals {
      margin-top: 10px;
      border: 1px solid var(--line);
      border-radius: 12px;
      overflow: hidden;
    }
    .row { display: flex; justify-content: space-between; padding: 10px 11px; font-size: 12px; border-bottom: 1px solid var(--line); }
    .row:last-child { border-bottom: 0; }
    .row strong { color: #0f172a; }
    .grand {
      background: var(--accent-soft);
      font-size: 18px;
      font-weight: 800;
      color: var(--accent);
    }
    .final {
      margin-top: 12px;
      border: 1px dashed #a7f3d0;
      border-radius: 12px;
      background: #ecfdf3;
      color: var(--ok);
      padding: 10px 11px;
      font-size: 13px;
      font-weight: 700;
      display: flex;
      justify-content: space-between;
    }
    .foot {
      margin-top: 12px;
      color: var(--muted);
      font-size: 11px;
      text-align: left;
    }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="top">
      <p class="store">${name}</p>
      <p class="title">Comprovante de recebimento de pagamento</p>
    </div>
    <div class="inner">
    ${preview}
    <div class="meta">
      <div class="kv"><span>Pedido</span><strong>${code}</strong></div>
      <div class="kv"><span>Cliente</span><strong>${cust}</strong></div>
      <div class="kv"><span>Emitido em</span><strong>${new Date().toLocaleString("pt-BR")}</strong></div>
    </div>

    <p class="section-title">Formas de pagamento</p>
    <table>
      <thead>
        <tr>
          <th>Forma</th>
          <th style="text-align:right;">Valor</th>
        </tr>
      </thead>
      <tbody>${lineRows}</tbody>
    </table>

    <div class="totals">
      <div class="row"><span>Desconto</span><strong>-${formatBRL(input.discountAmount)}</strong></div>
      <div class="row"><span>Total a receber</span><strong>${formatBRL(input.finalAmount)}</strong></div>
      <div class="row grand"><span>Total recebido</span><span>${formatBRL(input.totalReceived)}</span></div>
    </div>

    <div class="final">
      <span>Status</span>
      <span>Recebimento conferido</span>
    </div>

    <p class="foot">Comprovante auxiliar para conferência de valores pagos pelo cliente.</p>
    </div>
  </div>
</body>
</html>`;
}
