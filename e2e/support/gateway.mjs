// Test double only, never shipped. Serves the built SSR app and, on the same origin, a stub of
// the backend auth rules: Origin + CSRF on mutations, __Host- cookies, refresh rotation with
// family revocation on reuse, and access tokens bound to the current refresh session.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createServer, request as forward } from 'node:http';
import { publicContent } from './content.mjs';

const port = Number(process.env.PORT ?? 4000);
const appPort = port + 1;
const origin = `http://localhost:${port}`;
const flags = 'Path=/; Secure; HttpOnly; SameSite=Strict';

const app = spawn(process.execPath, ['dist/clinica-racing-team/server/server.mjs'], {
  env: {
    ...process.env,
    PORT: String(appPort),
    NG_ALLOWED_HOSTS: 'localhost',
    CRT_API_ORIGIN: origin,
    CRT_SSR_CACHE_SECONDS: '0',
    PUBLIC_SITE_ORIGIN: 'https://crt.example.test',
  },
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM', 'exit']) process.on(signal, () => app.kill());

const realms = {
  admin: {
    cookie: '__Host-crt-refresh',
    me: '/admin/auth/me',
    profile: { id: 'e2e-admin', emailVerified: true, phoneVerified: false, permissions: [] },
  },
  customer: {
    cookie: '__Host-crt-customer-refresh',
    me: '/customer/profile',
    profile: {
      id: 'e2e-customer',
      version: 1,
      firstName: 'Cliente',
      lastName: 'De Prueba',
      country: 'PE',
      email: 'customer@example.test',
      phone: null,
      emailVerifiedAt: null,
      phoneVerifiedAt: null,
      documentType: null,
      documentNumber: null,
    },
  },
};
/** Fictitious fixtures that only exist inside this stub. */
const password = 'stub-only-password';
const refreshTokens = new Map(); // raw -> { realm, family, rotated, revoked }
const accessTokens = new Map(); // access -> refresh raw

function issue(res, realm, family = randomUUID()) {
  const raw = randomUUID();
  const access = randomUUID();
  refreshTokens.set(raw, { realm, family, rotated: false, revoked: false });
  accessTokens.set(access, raw);
  res.setHeader('Set-Cookie', `${realms[realm].cookie}=${raw}; ${flags}; Max-Age=3600`);
  send(res, 200, { accessToken: access, expiresIn: 300 });
}

function send(res, status, data, cache = 'no-store') {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    ...(cache && { 'Cache-Control': cache }),
  });
  res.end(
    JSON.stringify(
      status < 300
        ? { success: true, data, meta: {} }
        : { success: false, error: { code: 'STUB', message: 'stub' }, requestId: randomUUID() },
    ),
  );
}

function api(req, res, url, body) {
  const path = url.pathname.slice(7);
  if (path === '/health/ready') return send(res, 200, { status: 'ready' });
  // Like the backend: CMS reads carry no cache directive.
  if (path.startsWith('/public/')) {
    const reply = (r, status, data) => send(r, status, data, null);
    return publicContent(res, path, reply, url.searchParams);
  }
  const realm = path.split('/')[1];
  const config = realms[realm];
  if (!config) return send(res, 404);
  if (
    req.method !== 'GET' &&
    (req.headers.origin !== origin || req.headers['x-crt-csrf'] !== '1')
  ) {
    return send(res, 403);
  }
  const cookie = (req.headers.cookie ?? '')
    .split('; ')
    .find((part) => part.startsWith(`${config.cookie}=`))
    ?.slice(config.cookie.length + 1);

  if (path === `/${realm}/auth/login`) {
    return body.password === password ? issue(res, realm) : send(res, 401);
  }
  if (path === `/${realm}/auth/refresh`) {
    const session = refreshTokens.get(cookie);
    if (!session || session.revoked) return send(res, 401);
    if (session.rotated) {
      for (const s of refreshTokens.values()) if (s.family === session.family) s.revoked = true;
      return send(res, 401);
    }
    session.rotated = true;
    // Delay so that unserialised tabs would collide.
    return setTimeout(() => issue(res, realm, session.family), 150);
  }

  const access = req.headers.authorization?.replace('Bearer ', '');
  const session = refreshTokens.get(accessTokens.get(access));
  if (!session || session.realm !== realm || session.rotated || session.revoked) {
    return send(res, 401);
  }
  if (path === config.me) return send(res, 200, config.profile);
  if (path === `/${realm}/auth/logout`) {
    for (const s of refreshTokens.values()) if (s.family === session.family) s.revoked = true;
    res.setHeader('Set-Cookie', `${config.cookie}=; ${flags}; Max-Age=0`);
    return send(res, 200, { accepted: true });
  }
  return send(res, 404);
}

createServer((req, res) => {
  if (req.url.startsWith('/api/v1/')) {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => api(req, res, new URL(req.url, origin), raw ? JSON.parse(raw) : {}));
    return;
  }
  const upstream = forward(
    { port: appPort, path: req.url, method: req.method, headers: req.headers },
    (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    },
  );
  upstream.on('error', () => res.writeHead(503).end());
  req.pipe(upstream);
}).listen(port);
