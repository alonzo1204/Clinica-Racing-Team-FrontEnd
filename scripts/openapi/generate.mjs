// Regenerates src/app/api/generated from the contract snapshot. Requires Java 17+.
// Run with `npm run api:generate`; the output is versioned and CI rejects drift.
//
// One client per domain: each has its own DefaultService, so the public operations stay out of
// the initial bundle, which only needs authentication. To consume a new endpoint add its path
// (prefix match) to the domain that uses it.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const root = 'src/app/api/generated';
const DOMAINS = {
  core: [
    '/health/ready',
    '/admin/auth/login',
    '/admin/auth/refresh',
    '/admin/auth/me',
    '/admin/auth/logout',
    '/customer/auth/login',
    '/customer/auth/refresh',
    '/customer/auth/logout',
    '/customer/profile',
  ],
  raffles: [
    '/public/raffles',
    '/public/raffles/{slug}',
    '/public/raffles/{slug}/prizes',
    '/public/raffles/{slug}/terms',
    '/public/raffles/{slug}/results',
  ],
  account: [
    '/customer/auth/register',
    '/customer/auth/activate',
    '/customer/auth/forgot',
    '/customer/auth/recover',
    '/customer/auth/revoke-all',
    '/customer/auth/change-password',
    '/customer/auth/verification',
  ],
  content: [
    '/public/home',
    '/public/settings',
    '/public/cms',
    '/public/services',
    '/public/gallery',
    '/public/promotions',
    '/public/banners',
  ],
  catalog: ['/public/products'],
  motorcycles: ['/public/motorcycles'],
  search: ['/public/search'],
  'admin-content': [
    '/admin/settings',
    '/admin/media',
    '/admin/cms',
    '/admin/banners',
    '/admin/services',
    '/admin/gallery',
  ],
  'admin-catalog': ['/admin/products', '/admin/motorcycles', '/admin/promotions'],
  'admin-raffles': [
    '/admin/raffles',
    '/admin/purchases',
    '/admin/participants',
    '/admin/customers',
    '/admin/audit',
  ],
  'admin-finance': [
    '/admin/payment-methods',
    '/admin/payment-movements',
    '/admin/payments',
    '/admin/payment-cases',
    '/admin/payment-providers',
    '/admin/reconciliation-results',
    '/admin/evidence-extractions',
  ],
  'admin-operations': [
    '/admin/automation',
    '/admin/deliveries',
    '/admin/operations',
    '/admin/analytics',
  ],
};

const java = spawnSync('java', ['-version']);
if (java.status !== 0) {
  console.error('Java 17+ is required to generate the API client.');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const cli = join(
  dirname(require.resolve('@openapitools/openapi-generator-cli/package.json')),
  'main.js',
);

/** Names of the sibling models imported by a generated file. */
const imports = (file) =>
  [...readFileSync(file, 'utf8').matchAll(/from '(?:\.\.\/model|\.)\/([A-Za-z0-9]+)'/g)].map(
    (match) => match[1],
  );

// The CLI goes through a shell, where the `|` of the filter cannot travel as an argument.
const config = join(tmpdir(), 'crt-openapi-generator.yaml');
const shared = readFileSync('openapi-generator.config.yaml', 'utf8');

rmSync(root, { recursive: true, force: true });
for (const [domain, paths] of Object.entries(DOMAINS)) {
  const out = join(root, domain);
  writeFileSync(config, `${shared}openapiNormalizer:\n  FILTER: 'path:${paths.join('|')}'\n`);
  const result = spawnSync(
    process.execPath,
    [
      cli,
      'generate',
      ...['-g', 'typescript-angular'],
      ...['-i', 'docs/contracts/openapi.json'],
      ...['-o', out],
      ...['-c', config],
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  if (result.status !== 0) process.exit(result.status ?? 1);
  prune(out, domain);
}

rmSync(config, { force: true });

/** The generator emits every contract model; keep only those the filtered services reach. */
function prune(out, domain) {
  const modelDir = join(out, 'model');
  const pending = readdirSync(join(out, 'api')).flatMap((file) => imports(join(out, 'api', file)));
  const used = new Set();
  while (pending.length) {
    const name = pending.pop();
    if (name === 'models' || used.has(name)) continue;
    used.add(name);
    pending.push(...imports(join(modelDir, `${name}.ts`)));
  }
  for (const file of readdirSync(modelDir)) {
    if (!used.has(file.replace(/\.ts$/, ''))) rmSync(join(modelDir, file));
  }
  writeFileSync(
    join(modelDir, 'models.ts'),
    [...used]
      .sort()
      .map((name) => `export * from './${name}';\n`)
      .join(''),
  );
  for (const extra of ['README.md', 'git_push.sh', '.gitignore', '.openapi-generator']) {
    rmSync(join(out, extra), { recursive: true, force: true });
  }
  rmSync(join(out, '.openapi-generator-ignore'), { force: true });
  console.log(`Generated ${domain} client with ${used.size} models.`);
}
