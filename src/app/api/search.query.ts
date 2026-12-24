/** Limits of `GET /public/search`: the API trims the term and rejects markup. */
export const MIN_TERM = 2;
export const MAX_TERM = 80;

/** Same clean-up the API applies, so equal searches are asked once. */
export function normalizeTerm(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFKC')
    .replace(/[<>\0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TERM)
    .trim();
}
