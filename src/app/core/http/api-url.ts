const PARSE_ORIGIN = 'http://api.invalid';

/**
 * Path below the API base (`/admin/auth/me`) or `null` when the request targets anything else.
 * Credentials are only ever added when this returns a path.
 */
export function apiPath(url: string, apiBaseUrl: string): string | null {
  const base = new URL(apiBaseUrl, PARSE_ORIGIN);
  const target = new URL(url, PARSE_ORIGIN);
  const prefix = `${base.pathname.replace(/\/$/, '')}/`;

  if (target.origin !== base.origin || !target.pathname.startsWith(prefix)) return null;
  return target.pathname.slice(prefix.length - 1);
}

export const isSafeMethod = (method: string) => method === 'GET' || method === 'HEAD';
