export function parseContentDispositionFilename(
  disposition: string | undefined,
  fallback: string,
): string {
  if (!disposition) return fallback;
  const star = disposition.match(/filename\*=UTF-8''([^;\s]+)|filename\*=["']?UTF-8''([^;\s"']+)/i);
  const starVal = star?.[1] ?? star?.[2];
  if (starVal) {
    try {
      return decodeURIComponent(starVal.replace(/^["']|["']$/g, ""));
    } catch {
      return starVal;
    }
  }
  const quoted = disposition.match(/filename="((?:[^"\\]|\\.)*)"/i);
  if (quoted?.[1]) return quoted[1].replace(/\\"/g, '"');
  const loose = disposition.match(/filename=([^;\s]+)/i);
  if (loose?.[1]) return loose[1].replace(/^["']|["']$/g, "");
  return fallback;
}

export function downloadPdfBuffer(buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.click();
  URL.revokeObjectURL(url);
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const r = reader.result;
      if (typeof r !== "string") {
        reject(new Error("Falha ao ler o PDF."));
        return;
      }
      const comma = r.indexOf(",");
      resolve(comma >= 0 ? r.slice(comma + 1) : r);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Falha ao ler o PDF."));
    reader.readAsDataURL(blob);
  });
}

export function arrayBufferToBase64Pdf(buffer: ArrayBuffer): Promise<string> {
  return blobToBase64(new Blob([buffer], { type: "application/pdf" }));
}
