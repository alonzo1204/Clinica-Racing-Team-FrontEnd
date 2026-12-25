/// <reference types="node" />
import type { RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { BASE_HEADERS, routeShape } from './security-headers';
import type { ServerConfig } from './server-config';

/** One JSON line per event. Never pass bodies, headers, query strings or error payloads. */
export function log(level: 'info' | 'error', event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...data });
  if (level === 'error') console.error(line);
  else console.log(line);
}

/** Security headers for every response, plus a log line for failures and rate limits. */
export function baseline(config: ServerConfig): RequestHandler {
  return (req, res, next) => {
    for (const [name, value] of Object.entries(BASE_HEADERS)) res.setHeader(name, value);
    // Browsers ignore HSTS over plain HTTP; no preload or subdomains until the domain is known.
    if (config.hstsMaxAge > 0) {
      res.setHeader('Strict-Transport-Security', `max-age=${config.hstsMaxAge}`);
    }
    if (config.appEnv === 'staging') res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    const started = Date.now();
    const requestId = randomUUID();
    // Read now: mounted handlers rewrite `req.url`.
    const route = routeShape(req.originalUrl);
    res.on('finish', () => {
      if (res.statusCode < 500 && res.statusCode !== 429) return;
      log('error', 'request.failed', {
        requestId,
        upstreamRequestId: res.getHeader('x-request-id'),
        method: req.method,
        route,
        status: res.statusCode,
        ms: Date.now() - started,
      });
    });
    next();
  };
}

/** No page and no API call while the site is down on purpose; nothing looks operational. */
export const maintenance: RequestHandler = (req, res) => {
  res.status(503).setHeader('Retry-After', '600');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.originalUrl.startsWith('/api/')) {
    res.json({ success: false, error: { code: 'MAINTENANCE', message: 'Maintenance' } });
    return;
  }
  res
    .type('html')
    .send(
      '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>En mantenimiento · Clínica Racing Team</title></head><body>' +
        '<main><h1>Estamos en mantenimiento</h1><p>Vuelve a intentarlo en unos minutos. ' +
        'Por ahora no se reciben pedidos ni comprobantes.</p></main></body></html>',
    );
};
