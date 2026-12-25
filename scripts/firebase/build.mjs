// Test deployment on Firebase Hosting (static, no server): the browser build rendered on the
// client, with the DEMO data frozen as files. No backend, sign-in or purchases, and never indexed.
// Run after `ng build`: node scripts/firebase/build.mjs
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { dirname } from 'node:path';
import { URLSearchParams } from 'node:url';
import { publicContent } from '../../demo/content.mjs';

const ORIGIN = 'https://clinica-racing-team.web.app';
const out = 'dist/firebase';
const site = `${out}/site`;
rmSync(out, { recursive: true, force: true });
cpSync('dist/clinica-racing-team/browser', site, { recursive: true });
// Search engines stay out; the crawlers that draw the share card may read.
writeFileSync(
  `${site}/robots.txt`,
  'User-agent: facebookexternalhit\nAllow: /\n\nUser-agent: WhatsApp\nAllow: /\n\nUser-agent: *\nDisallow: /\n',
);
const shell = readFileSync(`${site}/index.csr.html`, 'utf8');

function write(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

/** What the demo API answers for a path, or null when it has nothing. */
function ask(path) {
  let status = 200;
  let body = null;
  const res = {
    writeHead: (code) => (status = code),
    end: (content) => (body = content),
  };
  publicContent(
    res,
    path,
    (_res, code, data) => {
      status = code;
      body = data ?? null;
    },
    new URLSearchParams('pageSize=100'),
  );
  return status === 200 ? body : null;
}

const paths = [
  '/public/settings',
  '/public/home',
  '/public/banners',
  '/public/promotions',
  '/public/search',
  '/public/cms/ABOUT_US',
  '/public/products',
  '/public/products/brands',
  '/public/products/categories',
  '/public/motorcycles',
  '/public/motorcycles/brands',
  '/public/motorcycles/models',
  '/public/motorcycles/segments',
  '/public/services',
  '/public/gallery',
  '/public/raffles',
];
for (const [list, sections] of [
  ['products', ['related']],
  ['motorcycles', ['related']],
  ['services', []],
  ['gallery', []],
  ['raffles', ['prizes', 'terms', 'results']],
]) {
  for (const { slug } of ask(`/public/${list}`).items) {
    paths.push(`/public/${list}/${slug}`);
    paths.push(...sections.map((section) => `/public/${list}/${slug}/${section}`));
  }
}

const rewrites = [];
const media = new Set();
for (const [number, path] of paths.entries()) {
  const data = ask(path);
  if (!data) continue;
  const json = JSON.stringify({ success: true, data, meta: {} });
  write(`${site}/demo-data/${number}.json`, json);
  rewrites.push({ source: `/api/v1${path}`, destination: `/demo-data/${number}.json` });
  for (const [, id] of json.matchAll(/"mediaId":"([0-9a-f-]+)"/g)) media.add(id);
}
for (const id of media) {
  for (const variant of ['thumbnail', 'medium', 'large']) {
    const bytes = ask(`/public/media/${id}/${variant}`);
    if (bytes) write(`${site}/api/v1/public/media/${id}/${variant}`, bytes);
  }
}
// WhatsApp does not run the application: every address carries its card already in the HTML.
const escape = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function page(path, title, description, image) {
  const tags = [
    ['og:type', 'website'],
    ['og:locale', 'es_PE'],
    ['og:site_name', 'Clínica Racing Team'],
    ['og:title', title],
    ['og:description', description],
    ['og:url', ORIGIN + path],
    ['og:image', ORIGIN + image],
    ['og:image:type', 'image/jpeg'],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
  ].map(([key, value]) => `<meta property="${key}" content="${escape(value)}" />`);
  tags.push(`<meta name="description" content="${escape(description)}" />`);
  tags.push('<meta name="twitter:card" content="summary_large_image" />');
  write(
    `${site}${path === '/' ? '' : path}/index.html`,
    shell.replace('</head>', () => `${tags.join('')}</head>`),
  );
}

const about = 'Motos, repuestos, taller y sorteos para quienes viven sobre dos ruedas.';
for (const [path, title] of [
  ['/', 'Clínica Racing Team'],
  ['/productos', 'Productos y repuestos · CRT'],
  ['/motocicletas', 'Motocicletas · CRT'],
  ['/sorteos', 'Sorteos · CRT'],
  ['/promociones', 'Promociones · CRT'],
  ['/servicios', 'Servicios · CRT'],
  ['/proyectos', 'Proyectos · CRT'],
  ['/galeria', 'Galería · CRT'],
  ['/nosotros', 'Nosotros · CRT'],
  ['/contacto', 'Contacto · CRT'],
]) {
  page(path, title, about, '/assets/og-card.jpg');
}

// Each product, motorcycle, service, project and raffle shows its own photograph.
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const cards = new Map();
async function card(mediaId) {
  if (!cards.has(mediaId)) {
    const photo = ask(`/public/media/${mediaId}/large`).toString('base64');
    await tab.setContent(
      `<body style="margin:0;background:#08090b"><img src="data:image/webp;base64,${photo}" style="width:1200px;height:614px;object-fit:contain"><div style="height:16px;background:linear-gradient(90deg,#ed0712 70%,#009b39 70%)"></div>`,
    );
    mkdirSync(`${site}/assets/og`, { recursive: true });
    await tab.screenshot({ path: `${site}/assets/og/${mediaId}.jpg`, type: 'jpeg', quality: 80 });
    cards.set(mediaId, `/assets/og/${mediaId}.jpg`);
  }
  return cards.get(mediaId);
}
for (const list of ['products', 'motorcycles', 'services', 'gallery', 'raffles']) {
  const route = { products: 'productos', motorcycles: 'motocicletas', services: 'servicios' };
  Object.assign(route, { gallery: 'proyectos', raffles: 'sorteos' });
  for (const { slug } of ask(`/public/${list}`).items) {
    const item = ask(`/public/${list}/${slug}`);
    const title = item.name ?? item.title;
    const price = item.effectivePrice ?? item.unitPrice;
    const text = price ? `S/ ${price} · Clínica Racing Team` : about;
    page(`/${route[list]}/${slug}`, title, text, await card(item.images[0].mediaId));
  }
}
await browser.close();

// Anything else under /api is missing on purpose; every other address is the application.
rewrites.push({ source: '/api/**', destination: '/demo-data/unavailable.json' });
write(`${site}/demo-data/unavailable.json`, '{"success":false,"error":{"code":"DEMO"}}');
rewrites.push({ source: '**', destination: '/index.html' });

const header = (source, values) => ({
  source,
  headers: Object.entries(values).map(([key, value]) => ({ key, value })),
});
write(
  `${out}/firebase.json`,
  JSON.stringify(
    {
      hosting: {
        public: 'site',
        trailingSlash: false,
        rewrites,
        headers: [
          header('**', {
            'X-Robots-Tag': 'noindex, nofollow',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Cache-Control': 'no-cache',
          }),
          header('/api/v1/public/media/**', { 'Content-Type': 'image/webp' }),
        ],
      },
    },
    null,
    2,
  ),
);
console.log(`Listo en ${out}: ${rewrites.length - 2} respuestas y ${media.size} imágenes.`);
