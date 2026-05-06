import { documentsService } from "@/service";
import { downloadPdfBuffer } from "./pdfBinary";

export async function downloadOrderReceiptPdf(orderId: string): Promise<void> {
  const { buffer, filename } = await documentsService.getPedidoPdf(orderId);
  downloadPdfBuffer(buffer, filename);
}
