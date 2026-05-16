import { documentsService } from "@/service";
import type { PrintTemplateModel } from "@/types/store-config";
import { deliverPdfDocument } from "./printDocument";

export async function downloadPaymentReceiptPdf(
  orderId: string,
  templateModel?: PrintTemplateModel,
): Promise<void> {
  const { buffer, filename } = await documentsService.getRecebimentoPdf(orderId);
  deliverPdfDocument(buffer, filename, templateModel);
}

export async function downloadPaymentInstallmentReceiptPdf(
  installmentId: string,
  templateModel?: PrintTemplateModel,
): Promise<void> {
  const { buffer, filename } =
    await documentsService.getRecebimentoIntallmentPdf(installmentId);
  deliverPdfDocument(buffer, filename, templateModel);
}
