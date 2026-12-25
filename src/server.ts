import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import compression from 'compression';
import express from 'express';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { apiProxy } from './app/core/server/api-proxy';
import {
  assetCacheControl,
  contentSecurityPolicy,
  NONCE_PLACEHOLDER,
  pageCacheControl,
} from './app/core/server/security-headers';
import { readServerConfig } from './app/core/server/server-config';
import { baseline, log, maintenance } from './app/core/server/server-middleware';
import { detailPaths, robotsTxt, sitemapXml, STATIC_PATHS } from './app/core/server/site-files';

const browserDistFolder = join(import.meta.dirname, '../browser');
const { config, problems } = readServerConfig(process.env);

const app = express();
const angularApp = new AngularNodeAppEngine();
app.disable('x-powered-by');

/** Liveness of this process only: it stays healthy while the API is down. */
app.get('/healthz', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: 'ok' });
});

app.use(baseline(config));
if (config.maintenance) app.use(maintenance);

/** Before compression: API answers are passed through as they come. */
if (config.apiProxy && config.apiOrigin) {
  app.use('/api/v1', apiProxy(config.apiOrigin, config.clientIpHeader));
}
/** Without the proxy, a reverse proxy serves the API. Never render a page for an API address. */
app.use('/api', (_req, res) => {
  res.sendStatus(404);
});

/** Text responses travel compressed; rendered pages carry no secrets. */
app.use(compression());

/** Private areas are client rendered and must never be indexed. */
app.use(['/account', '/admin'], (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

/** Checkout and tracking handle personal data. */
app.use(/^\/(seguimiento|sorteos\/[^/]+\/comprar)/, (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

/** Internal search results must not be indexed, whatever the term. */
app.use('/buscar', (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex');
  next();
});

/** Built from configuration, so they precede the static copy in public/. */
app.get('/robots.txt', (_req, res) => {
  const body =
    config.appEnv === 'staging' ? 'User-agent: *\nDisallow: /\n' : robotsTxt(config.siteOrigin);
  res.type('text/plain').send(body);
});

let sitemap: { expires: number; body: string } | null = null;

app.get('/sitemap.xml', async (_req, res) => {
  const origin = config.siteOrigin;
  if (!origin || config.appEnv === 'staging') {
    res.sendStatus(404);
    return;
  }
  if (!sitemap || sitemap.expires < Date.now()) {
    const details = await detailPaths(config.apiOrigin);
    sitemap = {
      expires: Date.now() + 600_000,
      body: sitemapXml(origin, [...STATIC_PATHS, ...details]),
    };
  }
  res.type('application/xml').send(sitemap.body);
});

/** The page shell still has its nonce placeholder: it is only served through Angular. */
app.use('/index.csr.html', (_req, res) => {
  res.sendStatus(404);
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, path) => res.setHeader('Cache-Control', assetCacheControl(path)),
  }),
);

/** Gives each page its own script and style nonce. */
async function protect(response: Response, path: string): Promise<Response> {
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  const nonce = randomBytes(16).toString('base64');
  const html = (await response.text()).replaceAll(NONCE_PLACEHOLDER, nonce);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('content-security-policy', contentSecurityPolicy(nonce));
  headers.set('cache-control', pageCacheControl(path));
  return new Response(html, { status: response.status, headers });
}

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then(async (response) =>
      response ? writeResponseToNodeResponse(await protect(response, req.path), res) : next(),
    )
    .catch((error: unknown) => {
      log('error', 'render.failed', { name: error instanceof Error ? error.name : 'unknown' });
      if (res.headersSent) res.destroy();
      else res.sendStatus(500);
    });
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  if (problems.length) {
    log('error', 'config.invalid', { problems });
    // Outside production an invalid value is ignored and reported; in production it is fatal.
    if (process.env['NODE_ENV'] === 'production') process.exit(1);
  }
  const server = app.listen(config.port, (error) => {
    if (error) throw error;
    log('info', 'server.started', {
      port: config.port,
      env: config.appEnv,
      apiProxy: config.apiProxy,
      maintenance: config.maintenance,
    });
  });
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => {
      log('info', 'server.stopping', { signal });
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10_000).unref();
    });
  }
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
