import { documentsService } from "@/service";
import type { PrintTemplateModel } from "@/types/store-config";
import { deliverPdfDocument } from "./printDocument";

export async function downloadOrderReceiptPdf(
  orderId: string,
  templateModel?: PrintTemplateModel,
): Promise<void> {
  const { buffer, filename } = await documentsService.getPedidoPdf(orderId);
  deliverPdfDocument(buffer, filename, templateModel);
}
