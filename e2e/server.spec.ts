import { expect, test } from '@playwright/test';
import { ChildProcess, spawn } from 'node:child_process';
import { createServer, IncomingHttpHeaders, request as httpRequest, Server } from 'node:http';
import { AddressInfo } from 'node:net';

/** The production Node server on its own, in front of a minimal fake API. Needs a build. */
const ENTRY = 'dist/clinica-racing-team/server/server.mjs';
const seen: { url: string; headers: IncomingHttpHeaders; body: string }[] = [];
let api: Server;
let apiOrigin: string;
const running: ChildProcess[] = [];

test.beforeAll(async () => {
  api = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      seen.push({ url: req.url ?? '', headers: req.headers, body });
      if (req.url === '/api/v1/slow-down') {
        res.writeHead(429).end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Set-Cookie': ['__Host-a=1; Path=/; Secure; HttpOnly', '__Host-b=2; Path=/; Secure'],
      });
      res.end('{"success":true,"data":{}}');
    });
  });
  await new Promise<void>((resolve) => api.listen(0, '127.0.0.1', resolve));
  apiOrigin = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
});

test.afterAll(() => {
  running.forEach((child) => child.kill());
  api.close();
});

function start(port: number, env: Record<string, string>) {
  const child = spawn(process.execPath, [ENTRY], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      NG_ALLOWED_HOSTS: 'localhost',
      CRT_API_ORIGIN: apiOrigin,
      PUBLIC_SITE_ORIGIN: 'https://crt.example.test',
      ...env,
    },
  });
  running.push(child);
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const exited = new Promise<number | null>((resolve) => child.on('exit', resolve));
  return { url: `http://localhost:${port}`, output: () => output, exited };
}

async function ready(url: string) {
  await expect
    .poll(async () => (await fetch(`${url}/healthz`).catch(() => null))?.status)
    .toBe(200);
}

test('pages carry a fresh nonce, security headers and a cache policy', async () => {
  const site = start(4310, { HSTS_MAX_AGE: '300' });
  await ready(site.url);

  const first = await fetch(`${site.url}/contacto`);
  const csp = first.headers.get('content-security-policy') ?? '';
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  const html = await first.text();
  expect(nonce).toBeTruthy();
  expect(html).toContain(`nonce="${nonce}"`);
  expect(html).not.toContain('CRT_CSP_NONCE');
  expect(csp).not.toContain("'unsafe-eval'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(first.headers.get('x-content-type-options')).toBe('nosniff');
  expect(first.headers.get('strict-transport-security')).toBe('max-age=300');
  expect(first.headers.get('x-powered-by')).toBeNull();
  expect(first.headers.get('cache-control')).toBe('private, no-cache');

  const again = await fetch(`${site.url}/contacto`);
  expect(again.headers.get('content-security-policy')).not.toBe(csp);
  expect((await fetch(`${site.url}/admin`)).headers.get('cache-control')).toBe('no-store');
  expect((await fetch(`${site.url}/index.csr.html`)).status).toBe(404);

  const script = /src="(main-[^"]+\.js)"/.exec(html)?.[1];
  const asset = await fetch(`${site.url}/${script}`);
  expect(asset.headers.get('cache-control')).toContain('immutable');
  // Without API_PROXY a reverse proxy owns /api.
  expect((await fetch(`${site.url}/api/v1/public/settings`)).status).toBe(404);
});

test('the proxy passes credentials through, drops forged addresses and never retries', async () => {
  const site = start(4311, { API_PROXY: 'true', CLIENT_IP_HEADER: 'x-edge-ip' });
  await ready(site.url);
  seen.length = 0;

  const response = await fetch(`${site.url}/api/v1/admin/auth/login?x=1`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://crt.example.test',
      'X-CRT-CSRF': '1',
      Authorization: 'Bearer test-only',
      Cookie: '__Host-a=1',
      'X-Forwarded-For': '1.2.3.4',
      'X-Edge-IP': '203.0.113.7',
    },
    body: '{"n":1}',
  });
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()).toHaveLength(2);
  expect(response.headers.get('cache-control')).toBe('no-store');
  const [sent] = seen;
  expect(sent.url).toBe('/api/v1/admin/auth/login?x=1');
  expect(sent.body).toBe('{"n":1}');
  expect(sent.headers).toMatchObject({
    origin: 'https://crt.example.test',
    'x-crt-csrf': '1',
    authorization: 'Bearer test-only',
    cookie: '__Host-a=1',
    'x-real-ip': '203.0.113.7',
    'x-forwarded-for': '203.0.113.7',
  });

  seen.length = 0;
  expect((await fetch(`${site.url}/api/v1/slow-down`)).status).toBe(429);
  expect(seen).toHaveLength(1);
  // Logged without query, body or credentials.
  await expect.poll(() => site.output()).toContain('"route":"/api/v1/slow-down"');
  expect(site.output()).not.toContain('test-only');
});

test('a body of any method stays framed on the way to the API', async () => {
  const site = start(4316, { API_PROXY: 'true' });
  await ready(site.url);
  seen.length = 0;
  const body = 'GET /api/v1/smuggled HTTP/1.1\r\nHost: x\r\n\r\n';
  const variants: Record<string, string>[] = [
    { 'Transfer-Encoding': 'chunked' },
    { Connection: 'content-length', 'Content-Length': String(body.length) },
  ];

  for (const headers of variants) {
    await new Promise<void>((resolve, reject) => {
      const request = httpRequest(
        `${site.url}/api/v1/public/settings`,
        { method: 'DELETE', headers },
        (response) => response.resume().on('end', resolve),
      );
      request.on('error', reject);
      request.end(body);
    });
  }

  expect(seen.map((r) => r.url)).toEqual(['/api/v1/public/settings', '/api/v1/public/settings']);
  expect(seen.map((r) => r.body)).toEqual([body, body]);
});

test('an unreachable API answers 502 and the site stays alive', async () => {
  const site = start(4312, { API_PROXY: 'true', CRT_API_ORIGIN: 'http://127.0.0.1:1' });
  await ready(site.url);

  expect((await fetch(`${site.url}/api/v1/public/settings`)).status).toBe(502);
  expect((await fetch(`${site.url}/healthz`)).status).toBe(200);
});

test('maintenance mode closes pages and API, and staging is never indexed', async () => {
  const down = start(4313, { MAINTENANCE_MODE: 'true', API_PROXY: 'true' });
  await ready(down.url);
  seen.length = 0;
  const page = await fetch(`${down.url}/productos`);
  expect(page.status).toBe(503);
  expect(page.headers.get('retry-after')).toBe('600');
  expect((await fetch(`${down.url}/api/v1/public/products`)).status).toBe(503);
  expect(seen).toHaveLength(0);

  const staging = start(4314, { APP_ENV: 'staging', PUBLIC_SITE_ORIGIN: '' });
  await ready(staging.url);
  expect((await fetch(`${staging.url}/contacto`)).headers.get('x-robots-tag')).toContain('noindex');
  expect(await (await fetch(`${staging.url}/robots.txt`)).text()).toContain('Disallow: /\n');
});

test('refuses to start with a missing or unsafe configuration', async () => {
  const site = start(4315, { CRT_API_ORIGIN: 'http://api.example.test', NG_ALLOWED_HOSTS: '*' });

  expect(await site.exited).toBe(1);
  expect(site.output()).toContain('config.invalid');
  expect(site.output()).not.toContain('api.example.test');
});
