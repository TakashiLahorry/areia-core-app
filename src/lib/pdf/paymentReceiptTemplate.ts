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
        <td style="padding:10px 8px;font-size:13px;border-bottom:1px solid #e5e7eb;">${escapeHtml(l.label)}</td>
        <td style="padding:10px 8px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;"><strong>${formatBRL(l.amount)}</strong></td>
      </tr>`,
    )
    .join("");
  const lineRows =
    rows ||
    `<tr><td colspan="2" style="text-align:center;color:#64748b;padding:12px 0;">Nenhuma linha de recebimento informada.</td></tr>`;
  const platformLogo = "/logo.png";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;padding:22px;background:#eef1f5;font-family:Arial,'Segoe UI',sans-serif;color:#111827;">
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;margin:0 auto;border:1px solid #dfe4ea;border-radius:14px;background:#ffffff;box-shadow:0 2px 14px rgba(15,23,42,0.06);">
    <tr>
      <td style="padding:18px 20px;border-bottom:1px solid #e5e7eb;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;">
          <tr>
            <td>
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-right:10px;vertical-align:middle;">
                    <img src="${platformLogo}" alt="Logo plataforma" style="width:34px;height:34px;border-radius:999px;display:block;background:#eef2ff;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:22px;font-weight:700;line-height:1.2;color:#0f172a;">${name}</div>
                  </td>
                </tr>
              </table>
              <div style="font-size:12px;color:#64748b;margin-top:8px;">Comprovante de recebimento de pagamento</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 20px;">
        ${input.isPreview ? `<div style="margin:0 0 10px;padding:9px 10px;border:1px dashed #d97706;background:#fff7ed;color:#b45309;font-size:12px;font-weight:600;border-radius:8px;">PREVIEW - confira os valores antes de registrar o recebimento no sistema.</div>` : ""}

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #d7dee8;margin-bottom:14px;border-radius:10px;">
          <tr><td style="padding:10px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Pedido:</strong> ${code}</td></tr>
          <tr><td style="padding:10px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Cliente:</strong> ${cust}</td></tr>
          <tr><td style="padding:10px 12px;font-size:13px;"><strong>Emitido em:</strong> ${new Date().toLocaleString("pt-BR")}</td></tr>
        </table>

        <div style="font-size:11px;color:#166534;text-transform:uppercase;font-weight:700;margin-bottom:6px;">Formas de pagamento</div>
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:separate;border-spacing:0;border:1px solid #dce3eb;border-radius:10px;overflow:hidden;">
          <thead>
            <tr style="background:#0b6b3a;">
              <th style="text-align:left;padding:11px 10px;font-size:12px;color:#ffffff;">Forma</th>
              <th style="text-align:right;padding:11px 10px;font-size:12px;color:#ffffff;">Valor</th>
            </tr>
          </thead>
          <tbody>${lineRows}</tbody>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-top:14px;border:1px solid #dce3eb;border-collapse:collapse;border-radius:10px;overflow:hidden;">
          <tr><td style="padding:11px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;">Desconto</td><td style="padding:11px 12px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;"><strong>-${formatBRL(input.discountAmount)}</strong></td></tr>
          <tr><td style="padding:11px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;">Total a receber</td><td style="padding:11px 12px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb;"><strong>${formatBRL(input.finalAmount)}</strong></td></tr>
          <tr style="background:#edf8f1;"><td style="padding:12px;font-size:15px;color:#065f46;"><strong>Total recebido</strong></td><td style="padding:12px;font-size:15px;text-align:right;color:#065f46;"><strong>${formatBRL(input.totalReceived)}</strong></td></tr>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-top:12px;border:1px dashed #a7f3d0;background:#ecfdf3;border-radius:8px;">
          <tr>
            <td style="padding:10px;font-size:13px;color:#065f46;"><strong>Status:</strong> Recebimento conferido</td>
          </tr>
        </table>

        <div style="margin-top:14px;font-size:12px;color:#64748b;">Comprovante auxiliar para conferencia de valores pagos pelo cliente.</div>
        <div style="margin-top:10px;text-align:center;color:#94a3b8;font-size:10px;">
          <img src="${platformLogo}" alt="Logo plataforma" style="width:16px;height:16px;vertical-align:middle;opacity:0.65;margin-right:6px;border-radius:999px;" />
          Gerado pela plataforma
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
