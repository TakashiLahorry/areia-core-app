import { documentsService } from "@/service";
import { downloadPdfBuffer } from "./pdfBinary";

export async function downloadPaymentReceiptPdf(orderId: string): Promise<void> {
  const { buffer, filename } = await documentsService.getRecebimentoPdf(orderId);
  downloadPdfBuffer(buffer, filename);
}

export async function downloadPaymentInstallmentReceiptPdf(installmentId: string): Promise<void> {
  const { buffer, filename } = await documentsService.getRecebimentoIntallmentPdf(installmentId);
  downloadPdfBuffer(buffer, filename);
}
