/** Guards for every address that comes from the CMS before it reaches an `href`. */

/** Public routes that exist today. CMS links to anything else are not rendered. */
const INTERNAL =
  /^\/(?:(?:servicios|proyectos|productos|motocicletas)(?:\/[a-z0-9-]+)?|promociones|galeria|nosotros|contacto|account)?(?:#[\w-]+)?$/;

export const isInternalPath = (value: string) => INTERNAL.test(value);

export function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !/^https:\/\/[^\s\\<>]+$/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

/** E.164 digits without `+`, or `null` when the number cannot be a real one. */
export function phoneDigits(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const compact = value.replace(/[\s().-]/g, '');
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact.slice(1) : null;
}

/** Click-to-chat link. The visitor still has to press send; nothing is sent from here. */
export function whatsappUrl(number: unknown, ...message: (string | null | undefined)[]) {
  const digits = phoneDigits(number);
  if (!digits) return null;
  const text = message.filter(Boolean).join('\n').slice(0, 1000);
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
