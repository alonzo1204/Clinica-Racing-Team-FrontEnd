import { money } from '@shared/util/format';

/** Integer cents, so no floating point rounding. Shown as an estimate: the server decides. */
export function estimate(unitPrice: string, units: number, currency: string): string | null {
  const match = /^(\d+)\.(\d{2})$/.exec(unitPrice);
  const [, whole, fraction] = match ?? [];
  if (!whole || !fraction || !Number.isInteger(units) || units < 1) return null;
  const cents = BigInt(whole + fraction) * BigInt(units);
  const digits = cents.toString().padStart(3, '0');
  return money(`${digits.slice(0, -2)}.${digits.slice(-2)}`, currency);
}
