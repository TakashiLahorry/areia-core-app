export function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

export function formatPhoneDisplay(digits: string): string {
  const d = digitsOnly(digits).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length === 1) return `(${d}`;
  const dd = d.slice(0, 2);
  if (d.length === 2) return `(${dd})`;
  if (d.length === 3) return `(${dd}) ${d[2]}`;
  if (d.length <= 7) return `(${dd}) ${d[2]} ${d.slice(3)}`;
  return `(${dd}) ${d[2]} ${d.slice(3, 7)}-${d.slice(7, 11)}`;
}

export function formatWhatsappDisplay(digits: string): string {
  const d = digitsOnly(digits).slice(0, 10);
  if (d.length === 0) return "";
  const dd = d.slice(0, 2);
  if (d.length <= 2) return `(${dd}${d.length === 2 ? ")" : ""}`;
  const rest = d.slice(2, 10);
  if (rest.length <= 4) return `(${dd}) ${rest}`;
  return `(${dd}) ${rest.slice(0, 4)}-${rest.slice(4, 8)}`;
}

export function phoneToNationalPayload(digits: string): string {
  return digitsOnly(digits).slice(0, 11);
}

export function whatsappPayloadFromMobileDigits(elevenDigits: string): string | null {
  const d = digitsOnly(elevenDigits);
  if (d.length !== 11 || d[2] !== "9") return null;
  const dd = d.slice(0, 2);
  const eight = d.slice(3);
  if (eight.length !== 8) return null;
  return `+55${dd}${eight}`;
}

/**
 * Convert phone digits to database payload format: 55DD981760298
 * Accepts: 11 digits without 55 prefix
 * Returns: 55DD981760298 for database storage
 */
export function phoneDigitsToPayload(digits: string): string {
  const d = digitsOnly(digits).slice(0, 11);
  if (d.length !== 11) return "";
  return `55${d}`;
}

/**
 * Convert whatsapp from mobile format (11 digits) to payload: 55DD81760298
 * Accepts: 11 digits with 9 in position 2 (celular format)
 * Returns: 55DD81760298 for database storage
 */
export function whatsappFromMobileToPayload(elevenDigits: string): string {
  const d = digitsOnly(elevenDigits);
  if (d.length !== 11 || d[2] !== "9") return "";
  const dd = d.slice(0, 2);
  const eight = d.slice(3);
  return `55${dd}${eight}`;
}

/**
 * Convert whatsapp from 10 digits format to payload: 55DD81760298
 * Accepts: 10 digits (DD + 8 digits without 9)
 * Returns: 55DD81760298 for database storage
 */
export function whatsappFromTenToPayload(tenDigits: string): string {
  const d = digitsOnly(tenDigits).slice(0, 10);
  if (d.length !== 10) return "";
  return `55${d}`;
}

/**
 * Deprecated: Use whatsappFromTenToPayload instead
 * Kept for backwards compatibility
 */
export function whatsappPayloadFromTenDigits(tenDigits: string): string | null {
  const d = digitsOnly(tenDigits).slice(0, 10);
  if (d.length !== 10) return null;
  return `55${d}`;
}

export function isValidBrazilPhoneLength(digits: string): boolean {
  const n = digitsOnly(digits).length;
  return n === 10 || n === 11;
}

export function isValidWhatsappTenDigits(digits: string): boolean {
  return digitsOnly(digits).length === 10;
}

export function mobileDigitsToWhatsappDisplayDigits(elevenDigits: string): string {
  const d = digitsOnly(elevenDigits).slice(0, 11);
  if (d.length !== 11 || d[2] !== "9") return "";
  return d.slice(0, 2) + d.slice(3);
}

export function normalizePhoneFromApi(value: string | undefined): string {
  if (!value) return "";
  return digitsOnly(value).slice(0, 11);
}

export function normalizeWhatsappFromApi(value: string | undefined): string {
  if (!value) return "";
  let d = digitsOnly(value);
  if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
  return d.slice(0, 10);
}

export function formatCepDisplay(digits: string): string {
  const d = digitsOnly(digits).slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}

export function formatPhoneStoreInput(input: string): string {
  const d = digitsOnly(input).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length === 1) return `(${d}`;
  if (d.length === 2) return `(${d})`;
  if (d.length === 3) return `(${d.slice(0, 2)}) ${d[2]}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d[2]} ${d.slice(3)}`;
  return `(${d.slice(0, 2)}) ${d[2]} ${d.slice(3, 7)}-${d.slice(7, 11)}`;
}

export function formatWhatsappStoreInput(input: string): string {
  const d = digitsOnly(input).slice(0, 10);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}${d.length === 2 ? ")" : ""}`;
  const rest = d.slice(2, 10);
  if (rest.length <= 4) return `(${d.slice(0, 2)}) ${rest}`;
  return `(${d.slice(0, 2)}) ${rest.slice(0, 4)}-${rest.slice(4, 8)}`;
}

export function phoneStoreInputToPayload(input: string): string {
  const d = digitsOnly(input).slice(0, 11);
  if (d.length !== 11) return "";
  return `55${d}`;
}

export function whatsappStoreInputToPayload(input: string): string {
  const d = digitsOnly(input).slice(0, 10);
  if (d.length !== 10) return "";
  return `55${d}`;
}

export function phonePayloadToDigitsOnly(payload: string | undefined): string {
  if (!payload) return "";
  let d = digitsOnly(payload);
  if (d.startsWith("55") && d.length > 2) {
    d = d.slice(2);
  }
  return d.slice(0, 11);
}

export function whatsappPayloadToDigitsOnly(payload: string | undefined): string {
  if (!payload) return "";
  let d = digitsOnly(payload);
  if (d.startsWith("55") && d.length > 2) {
    d = d.slice(2);
  }
  return d.slice(0, 10);
}
