import type { ApiClient } from "./api";
import { parseContentDispositionFilename } from "@/lib/pdf/pdfBinary";

export class DocumentsService {
  constructor(private readonly client: ApiClient) { }

  async getPedidoPdf(orderId: string): Promise<{ buffer: ArrayBuffer; filename: string }> {
    const encoded = encodeURIComponent(orderId);
    const { data, contentDisposition } = await this.client.getBinary(
      `/documents/orders/${encoded}/pedido`,
    );
    const fallback = `nota-pedido-${orderId}.pdf`;
    return {
      buffer: data,
      filename: parseContentDispositionFilename(contentDisposition, fallback),
    };
  }

  async getRecebimentoPdf(orderId: string): Promise<{ buffer: ArrayBuffer; filename: string }> {
    const encoded = encodeURIComponent(orderId);
    const { data, contentDisposition } = await this.client.getBinary(
      `/documents/orders/${encoded}/recebimento`,
    );
    const fallback = `comprovante-${orderId}.pdf`;
    return {
      buffer: data,
      filename: parseContentDispositionFilename(contentDisposition, fallback),
    };
  }

  async getRecebimentoIntallmentPdf(installmentId: string): Promise<{ buffer: ArrayBuffer; filename: string }> {
    const encoded = encodeURIComponent(installmentId);
    const { data, contentDisposition } = await this.client.getBinary(
      `/documents/installments/${encoded}/recebimento`,
    );
    const fallback = `comprovante-${installmentId}.pdf`;
    return {
      buffer: data,
      filename: parseContentDispositionFilename(contentDisposition, fallback),
    };
  }
}
