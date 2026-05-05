/** EAN-13 check digit (first 12 digits → 13th). */
export function ean13CheckDigit(body12: string): string {
  const digits = body12.replace(/\D/g, "").slice(0, 12).padStart(12, "0").split("").map(Number);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += digits[i] * (i % 2 === 0 ? 1 : 3);
  }
  const mod = sum % 10;
  return String((10 - mod) % 10);
}

/** 13-digit numeric code (starts with 2 = typically internal use). */
export function generateInternalBarCode(): string {
  const rnd = crypto.getRandomValues(new Uint8Array(11));
  const body =
    `2${Array.from(rnd, (b) => (b % 10).toString())
      .join("")
      .slice(0, 11)}`.padEnd(12, "0").slice(0, 12);
  return body + ean13CheckDigit(body);
}
