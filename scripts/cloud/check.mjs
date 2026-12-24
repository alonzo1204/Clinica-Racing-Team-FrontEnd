// Read only check of a deployed backend: a few GETs, one image at most. No login, no writes.
// Usage: npm run cloud:check [-- https://api.example]
/* global fetch, AbortSignal */
const origin = new URL(
  process.argv[2] ??
    process.env.CRT_API_ORIGIN ??
    'https://clinica-racing-team-backend-production.up.railway.app',
).origin;

let failures = 0;

async function get(path) {
  try {
    const response = await fetch(`${origin}/api/v1${path}`, { signal: AbortSignal.timeout(15000) });
    const type = response.headers.get('content-type') ?? '';
    const body = type.includes('json') ? await response.json() : null;
    if (!type.includes('json')) await response.arrayBuffer();
    const items = body?.data?.items;
    console.log(
      `${response.status} ${path}` +
        (Array.isArray(items) ? ` items=${items.length}` : '') +
        ` cache-control=${response.headers.get('cache-control') ?? '-'}` +
        ` ratelimit=${response.headers.get('ratelimit') ?? '-'}`,
    );
    // 404 is a valid answer for content that was never published.
    if (!response.ok && response.status !== 404) failures++;
    return response.ok ? body : null;
  } catch (error) {
    failures++;
    console.log(`ERR ${path} ${error instanceof Error ? error.message : error}`);
    return null;
  }
}

console.log(origin);
if (!(await get('/health/ready'))) {
  console.log('Not ready: nothing else was requested.');
  process.exit(1);
}
for (const path of ['/public/settings', '/public/home', '/public/services', '/public/gallery']) {
  await get(path);
}
let image = null;
for (const resource of ['products', 'motorcycles']) {
  const list = await get(`/public/${resource}?pageSize=1`);
  const item = list?.data?.items?.[0];
  if (!item) continue;
  await get(`/public/${resource}/${item.slug}`);
  image ??= item.images?.[0]?.mediaId;
}
await get('/public/motorcycles/brands');
await get('/public/promotions?pageSize=1');
// Two characters: the backend never records demand for a term this short.
await get('/public/search?q=zz&pageSize=1');
if (image) await get(`/public/media/${image}/thumbnail`);
process.exit(failures ? 1 : 0);
