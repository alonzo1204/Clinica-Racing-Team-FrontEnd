export function money(amount: unknown, currency: unknown): string | null {
  if (typeof amount !== 'string' || !/^\d+(\.\d+)?$/.test(amount)) return null;
  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return null;
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(Number(amount));
}

/** Fixed time zone so server and browser print the same day. */
export function longDate(value: unknown, timeZone = 'America/Lima'): string | null {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone }).format(date);
}
