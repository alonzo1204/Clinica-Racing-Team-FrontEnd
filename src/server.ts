import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import compression from 'compression';
import express from 'express';
import { join } from 'node:path';
import { originFrom } from './app/core/server/server-env';
import { detailPaths, robotsTxt, sitemapXml, STATIC_PATHS } from './app/core/server/site-files';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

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
  res.setHeader('Cache-Control', 'no-store');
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
  res.type('text/plain').send(robotsTxt(originFrom(process.env['PUBLIC_SITE_ORIGIN'])));
});

let sitemap: { expires: number; body: string } | null = null;

app.get('/sitemap.xml', async (_req, res) => {
  const origin = originFrom(process.env['PUBLIC_SITE_ORIGIN']);
  if (!origin) {
    res.sendStatus(404);
    return;
  }
  if (!sitemap || sitemap.expires < Date.now()) {
    const details = await detailPaths(originFrom(process.env['CRT_API_ORIGIN']));
    sitemap = {
      expires: Date.now() + 600_000,
      body: sitemapXml(origin, [...STATIC_PATHS, ...details]),
    };
  }
  res.type('application/xml').send(sitemap.body);
});

/** The reverse proxy serves the API. Never render a page for an API address. */
app.use('/api', (_req, res) => {
  res.sendStatus(404);
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
