/// <reference types="node" />
import type { RequestHandler, Response } from 'express';
import { IncomingHttpHeaders, request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import { log } from './server-middleware';

/** Longer than the client's longest wait (receipt uploads: 120 s). */
const TIMEOUT_MS = 130_000;

/** Connection level headers, and everything a client could forge about its own address. */
const DROPPED = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'forwarded',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
];

function clean(headers: IncomingHttpHeaders): IncomingHttpHeaders {
  const named = String(headers.connection ?? '')
    .split(',')
    .map((name) => name.trim().toLowerCase());
  // `Connection` cannot be used to strip the length that delimits a body.
  const dropped = (name: string) =>
    DROPPED.includes(name) || (name !== 'content-length' && named.includes(name));
  return Object.fromEntries(Object.entries(headers).filter(([name]) => !dropped(name)));
}

function fail(res: Response, status: 502 | 504) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.status(status).setHeader('Cache-Control', 'no-store');
  res.json({ success: false, error: { code: 'PROXY_UNAVAILABLE', message: 'Unavailable' } });
}

/**
 * Same origin `/api/v1`. Bodies are streamed, cookies, `Origin`, CSRF and `Authorization` pass
 * through untouched, TLS certificates are verified and nothing is ever retried.
 */
export function apiProxy(
  origin: string,
  clientIpHeader: string | null,
  timeoutMs = TIMEOUT_MS,
): RequestHandler {
  const send = origin.startsWith('https:') ? httpsRequest : httpRequest;

  return (req, res) => {
    const target = new URL(origin + req.originalUrl);
    // `..` segments must not reach anything outside the API.
    if (!target.pathname.startsWith('/api/v1/')) {
      res.sendStatus(404);
      return;
    }

    const reported = clientIpHeader ? String(req.headers[clientIpHeader] ?? '') : '';
    const client = isIP(reported) ? reported : (req.socket.remoteAddress ?? '');
    const headers = clean(req.headers);
    // A body without a declared length stays delimited, whatever the method: otherwise its
    // bytes would be read by the backend as a second request.
    if (req.headers['transfer-encoding']) headers['transfer-encoding'] = 'chunked';
    headers['host'] = target.host;
    headers['x-real-ip'] = client;
    headers['x-forwarded-for'] = client;

    let timedOut = false;
    const upstream = send(target, { method: req.method, headers }, (answer) => {
      const passed = clean(answer.headers);
      passed['cache-control'] ??= 'no-store';
      res.writeHead(answer.statusCode ?? 502, passed);
      answer.pipe(res);
      answer.on('error', () => res.destroy());
    });

    upstream.setTimeout(timeoutMs, () => {
      timedOut = true;
      upstream.destroy();
    });
    upstream.on('error', (error: NodeJS.ErrnoException) => {
      log('error', 'proxy.failed', { code: timedOut ? 'TIMEOUT' : error.code });
      fail(res, timedOut ? 504 : 502);
    });
    res.on('close', () => {
      if (!res.writableFinished) upstream.destroy();
    });
    req.pipe(upstream);
  };
}
