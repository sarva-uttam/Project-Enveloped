// Money for manually entered quotes and payment records (supabase/migrations/20261202120000_quotes_payments_previews.sql).
// Amounts are integer minor units (cents), never floating point. The upfront part is 40% of the total rounded half up
// to the nearest minor unit, exactly as the database computes it; the balance is total minus upfront.
export const CURRENCIES = ['MUR', 'EUR', 'USD', 'GBP'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const UPFRONT_PERCENT = 40;
export const MAX_MINOR = 100_000_000_000;

export function splitTotal(totalMinor: number): { upfront: number; balance: number } {
  const upfront = Math.floor((totalMinor * UPFRONT_PERCENT + 50) / 100);
  return { upfront, balance: totalMinor - upfront };
}

/** Reads an amount typed by the owner ("12,500", "12 500.50") into minor units, or null when it is not a valid amount. */
export function parseAmount(text: string): number | null {
  const t = text.replace(/[\s,]/g, '');
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(t);
  if (!m) return null;
  const minor = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || '0');
  return minor > 0 && minor <= MAX_MINOR ? minor : null;
}

/** "MUR 12,500.00". Always two decimals so the exact amount is visible. */
export function formatMoney(minor: number, currency: string): string {
  const sign = minor < 0 ? '−' : '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100).toLocaleString('en-GB');
  return `${sign}${currency} ${whole}.${String(abs % 100).padStart(2, '0')}`;
}

/** Minor units back to the owner's input format ("12500.00"). */
export const amountInput = (minor: number): string => `${Math.floor(minor / 100)}.${String(minor % 100).padStart(2, '0')}`;
