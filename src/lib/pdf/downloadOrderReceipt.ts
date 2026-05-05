import type { Order } from "@/types/order";
import { buildOrderReceiptHtml } from "./orderReceiptTemplate";
import { downloadHtmlAsPdf } from "./htmlToPdf";

export async function downloadOrderReceiptPdf(order: Order, storeName: string): Promise<void> {
  const html = buildOrderReceiptHtml(order, storeName);
  const safeCode = (order.code ?? "pedido").replace(/[^\w.-]+/g, "_");
  await downloadHtmlAsPdf(html, { filename: `nota-pedido-${safeCode}.pdf` });
}
