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
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(l.label)}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatBRL(l.amount)}</td>
      </tr>`,
    )
    .join("");
  const preview = input.isPreview
    ? `<p style="margin:0 0 12px;padding:8px;background:#fef3c7;color:#92400e;font-size:12px;border-radius:6px;">Prévia — confira os valores antes de registrar o recebimento no sistema.</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Comprovante ${code}</title>
</head>
<body style="font-family:system-ui,Segoe UI,sans-serif;font-size:13px;color:#111827;line-height:1.45;">
  <div style="max-width:720px;margin:0 auto;">
    <h1 style="font-size:18px;margin:0 0 4px;">${name}</h1>
    <p style="margin:0;color:#6b7280;font-size:12px;">Comprovante de recebimento</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
    ${preview}
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
      <tr><td style="padding:4px 0;color:#6b7280;width:120px;">Pedido</td><td style="padding:4px 0;font-weight:600;">${code}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Cliente</td><td style="padding:4px 0;">${cust}</td></tr>
    </table>
    <p style="margin:0 0 8px;font-weight:600;">Formas de pagamento</p>
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="background:#f9fafb;">
          <th style="text-align:left;padding:8px;border-bottom:1px solid #e5e7eb;">Forma</th>
          <th style="text-align:right;padding:8px;border-bottom:1px solid #e5e7eb;width:120px;">Valor</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <table style="width:100%;margin-top:16px;">
      <tr>
        <td style="text-align:right;padding:6px 0;color:#6b7280;">Desconto no pedido</td>
        <td style="text-align:right;padding:6px 0;width:120px;">-${formatBRL(input.discountAmount)}</td>
      </tr>
      <tr>
        <td style="text-align:right;padding:6px 0;color:#6b7280;">Total a receber</td>
        <td style="text-align:right;padding:6px 0;">${formatBRL(input.finalAmount)}</td>
      </tr>
      <tr>
        <td style="text-align:right;padding:10px 0;font-size:15px;font-weight:700;">Total recebido</td>
        <td style="text-align:right;padding:10px 0;font-size:15px;font-weight:700;">${formatBRL(input.totalReceived)}</td>
      </tr>
    </table>
    <p style="margin-top:24px;font-size:11px;color:#9ca3af;">Comprovante auxiliar para o cliente. Mantenha o registro oficial no sistema.</p>
  </div>
</body>
</html>`;
}
