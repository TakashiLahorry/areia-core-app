// html2pdf.js has incomplete typings
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import html2pdf from "html2pdf.js";

export interface HtmlToPdfOptions {
  filename: string;
  marginMm?: number;
}

/**
 * Gera e baixa um PDF a partir de HTML completo (incluindo estilos inline).
 */
export async function downloadHtmlAsPdf(
  html: string,
  { filename, marginMm = 10 }: HtmlToPdfOptions,
): Promise<void> {
  const opt = {
    margin: marginMm,
    filename,
    image: { type: "jpeg" as const, quality: 0.96 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
    pagebreak: { mode: ["avoid-all", "css", "legacy"] as const },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (html2pdf() as any).set(opt).from(html).save();
}

/**
 * Gera o PDF a partir de HTML e retorna o conteúdo em base64 puro (sem prefixo data:).
 */
export async function htmlToPdfBase64(
  html: string,
  { filename, marginMm = 10 }: HtmlToPdfOptions,
): Promise<string> {
  const opt = {
    margin: marginMm,
    filename,
    image: { type: "jpeg" as const, quality: 0.96 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
    pagebreak: { mode: ["avoid-all", "css", "legacy"] as const },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dataUri: string = await (html2pdf() as any)
    .set(opt)
    .from(html)
    .output("datauristring");
  const commaIdx = dataUri.indexOf(",");
  return commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;
}
