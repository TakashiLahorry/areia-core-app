import { buildPaymentReceiptHtml, type PaymentReceiptInput } from "./paymentReceiptTemplate";
import { downloadHtmlAsPdf } from "./htmlToPdf";

export async function downloadPaymentReceiptPdf(input: PaymentReceiptInput): Promise<void> {
  const html = buildPaymentReceiptHtml(input);
  const safeCode = (input.orderCode ?? "recebimento").replace(/[^\w.-]+/g, "_");
  await downloadHtmlAsPdf(html, { filename: `comprovante-${safeCode}.pdf` });
}
