/** Placeholder in `index.html` (`ngCspNonce`), replaced by a fresh value in every response. */
export const NONCE_PLACEHOLDER = 'CRT_CSP_NONCE';

/**
 * Scripts and style elements need the nonce. Style *attributes* are allowed because server
 * rendering writes bound styles (image ratio, logo masks) as attributes; they cannot run code.
 */
export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export const BASE_HEADERS: Readonly<Record<string, string>> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

/** Pages with personal data. Never stored by a browser or an intermediary. */
export const isPrivatePath = (path: string) =>
  /^\/(account|admin|seguimiento)(\/|$)|^\/sorteos\/[^/]+\/comprar\/?$/i.test(path);

/** Public pages are revalidated: each one carries its own nonce. */
export const pageCacheControl = (path: string) =>
  isPrivatePath(path) ? 'no-store' : 'private, no-cache';

/** Cache life of a static file, by its path. Only content hashed names never change. */
export function assetCacheControl(path: string): string {
  if (/-[A-Za-z0-9_-]{8}\.(js|css)$/.test(path)) return 'public, max-age=31536000, immutable';
  if (/\.woff2$/.test(path)) return 'public, max-age=2592000';
  return 'public, max-age=3600';
}

/** Identifiers and tokens in a path are personal data: keep only the route shape. */
export const routeShape = (url: string) =>
  url
    .split(/[?#]/)[0]
    .split('/')
    .map((part) => (/^\d+$|[0-9a-f]{8}-[0-9a-f-]{27}|^.{25,}$/i.test(part) ? ':id' : part))
    .join('/')
    .slice(0, 200);
