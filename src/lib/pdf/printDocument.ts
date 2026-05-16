import type { PrintTemplateModel } from "@/types/store-config";
import { downloadPdfBuffer } from "./pdfBinary";

/** Abre o PDF numa nova aba e dispara a impressão (ideal para bobina 80mm). */
export function openPdfForPrint(buffer: ArrayBuffer): void {
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) {
    URL.revokeObjectURL(url);
    throw new Error("Não foi possível abrir a janela de impressão. Verifique o bloqueador de pop-ups.");
  }
  window.setTimeout(() => {
    try {
      opened.focus();
      opened.print();
    } catch {
      /* O visualizador de PDF do navegador pode bloquear print() programático. */
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
  }, 600);
}

export function deliverPdfDocument(
  buffer: ArrayBuffer,
  filename: string,
  templateModel?: PrintTemplateModel,
): void {
  if (templateModel === "reduced") {
    openPdfForPrint(buffer);
    return;
  }
  downloadPdfBuffer(buffer, filename);
}
