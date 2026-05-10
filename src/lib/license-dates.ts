/**
 * Alinhado à API (`license-calendar.util.ts`): dias em UTC para consistência com o servidor.
 */
export function getEffectiveExpirationDate(license: {
  expirationDate: Date | string;
  extraDays?: number | null;
}): Date {
  const base = new Date(license.expirationDate);
  const extra = license.extraDays ?? 0;
  if (extra <= 0) {
    return base;
  }
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + extra);
  return d;
}

function utcDayStart(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function getLicenseCalendarDaysRemaining(
  license: { expirationDate: Date | string; extraDays?: number | null },
  now: Date = new Date(),
): number {
  const effective = getEffectiveExpirationDate(license);
  const end = utcDayStart(effective);
  const start = utcDayStart(now);
  return Math.max(0, Math.round((end - start) / 86400000));
}

export function isPastLicenseExpirationCalendarDay(
  license: { expirationDate: Date | string; extraDays?: number | null },
  now: Date = new Date(),
): boolean {
  const effective = getEffectiveExpirationDate(license);
  return utcDayStart(now) > utcDayStart(effective);
}
