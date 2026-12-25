export type Area = '/admin' | '/account';

/** A customer who signed in from a purchase goes back to it. */
const CHECKOUT = /^\/sorteos\/[a-z0-9-]+\/comprar$/;

/** Only paths inside the same private area are accepted, which rules out open redirects. */
export function safeReturnUrl(value: unknown, area: Area): string {
  if (typeof value !== 'string' || value.includes('\\')) return area;
  if (area === '/account' && CHECKOUT.test(value)) return value;
  const inside = new RegExp(`^${area}(?=$|[/?#])`).test(value);
  return inside && !value.startsWith(`${area}/login`) ? value : area;
}

export const loginUrlTree = (area: Area, returnUrl: string, expired: boolean) => ({
  commands: [area, 'login'],
  queryParams: { returnUrl, reason: expired ? 'expired' : null },
});
