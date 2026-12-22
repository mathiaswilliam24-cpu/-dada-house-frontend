/**
 * Parse a YYYY-MM-DD date input as noon US Central time (UTC-6).
 * Avoids the UTC-midnight off-by-one bug: `new Date("2026-12-23")` returns
 * Dec 23 00:00 UTC = Dec 22 18:00 CST, showing the wrong day client-side.
 * Using noon CST lands safely on the correct calendar day in any display timezone.
 */
export function parseDateInput(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  return new Date(`${dateStr}T12:00:00-06:00`);
}

/**
 * Parse a YYYY-MM-DD date as end-of-day US Central time.
 * Use for deadlines and expiry dates (invoice due dates, promo code expiry).
 */
export function parseDateDeadline(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  return new Date(`${dateStr}T23:59:59-06:00`);
}

/**
 * Parse a YYYY-MM-DD date to a Unix timestamp (seconds) for Stripe APIs.
 * Always end-of-day CST so "Dec 23" expires at Dec 23 23:59:59 CST.
 */
export function parseDateToStripeTs(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  return Math.floor(new Date(`${dateStr}T23:59:59-06:00`).getTime() / 1000);
}
