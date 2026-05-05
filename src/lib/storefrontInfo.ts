import type { Store } from "@/types/store";

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function whatsappHref(phone?: string | null): string | null {
  if (!phone?.trim()) return null;
  const d = digitsOnly(phone);
  if (!d) return null;
  return `https://wa.me/${d}`;
}

export function whatsappHrefWithMessage(phone: string | null | undefined, message: string): string | null {
  const d = digitsOnly(phone || "");
  if (!d) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(message)}`;
}

export function instagramHref(link?: string | null): string | null {
  if (!link?.trim()) return null;
  const t = link.trim();
  if (/^https?:\/\//i.test(t)) return t;
  const handle = t.replace(/^@/, "").replace(/^\//, "");
  if (!handle) return null;
  return `https://www.instagram.com/${handle}`;
}

export function mailtoHref(email?: string | null): string | null {
  if (!email?.trim()) return null;
  return `mailto:${email.trim()}`;
}

export function telHref(phone?: string | null): string | null {
  if (!phone?.trim()) return null;
  const t = phone.trim().replace(/\s/g, "");
  return `tel:${t}`;
}

export function formatStoreAddressLine(store: Store): string | null {
  const line1 = [store.address, store.city, store.state].filter(Boolean).join(" · ");
  const zip = store.zipCode?.trim();
  if (!line1 && !zip) return null;
  if (line1 && zip) return `${line1} · CEP ${zip}`;
  if (zip) return `CEP ${zip}`;
  return line1 || null;
}
