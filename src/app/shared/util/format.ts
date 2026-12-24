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

/**
 * A previous price exists only when the backend applied a lower one over a published price.
 * `price` is what the backend charges now: the discount is never applied again here.
 */
export function prices(dto: {
  price?: unknown;
  effectivePrice?: unknown;
  saving?: unknown;
  currency?: unknown;
}) {
  const regular = money(dto.price, dto.currency);
  const effective = money(dto.effectivePrice, dto.currency);
  const lowered =
    !!regular && !!effective && Number(dto.effectivePrice) < Number(dto.price as string);
  return {
    price: regular && (effective ?? regular),
    previousPrice: lowered ? regular : null,
    saving: lowered ? savingLabel(dto) : null,
  };
}

/** The amount is the published one; the percentage is only a visual hint. */
function savingLabel(dto: { price?: unknown; saving?: unknown; currency?: unknown }) {
  const amount = money(dto.saving, dto.currency);
  if (!amount || !(Number(dto.saving) > 0)) return null;
  const percent = Math.round((Number(dto.saving) / Number(dto.price)) * 100);
  return percent > 0 && percent < 100 ? `${amount} (-${percent}%)` : amount;
}

/** Date and time with the zone named, the same on server and browser. */
export function dateTime(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const text = new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/Lima',
  }).format(date);
  return `${text} (hora de Perú)`;
}
