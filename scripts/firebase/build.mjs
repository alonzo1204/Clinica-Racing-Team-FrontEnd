// Test deployment on Firebase Hosting (static, no server): the browser build rendered on the
// client, with the DEMO data frozen as files. No backend, sign-in or purchases, and never indexed.
// Run after `ng build`: node scripts/firebase/build.mjs
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { URLSearchParams } from 'node:url';
import { publicContent } from '../../demo/content.mjs';

const out = 'dist/firebase';
const site = `${out}/site`;
rmSync(out, { recursive: true, force: true });
cpSync('dist/clinica-racing-team/browser', site, { recursive: true });
copyFileSync(`${site}/index.csr.html`, `${site}/index.html`);
writeFileSync(`${site}/robots.txt`, 'User-agent: *\nDisallow: /\n');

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
