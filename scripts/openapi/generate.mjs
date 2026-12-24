// Regenerates src/app/api/generated from the contract snapshot. Requires Java 17+.
// Run with `npm run api:generate`; the output is versioned and CI rejects drift.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const out = 'src/app/api/generated';
const java = spawnSync('java', ['-version']);
if (java.status !== 0) {
  console.error('Java 17+ is required to generate the API client.');
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
const require = createRequire(import.meta.url);
const cli = join(
  dirname(require.resolve('@openapitools/openapi-generator-cli/package.json')),
  'main.js',
);
const result = spawnSync(
  process.execPath,
  [
    cli,
    'generate',
    ...['-g', 'typescript-angular'],
    ...['-i', 'docs/contracts/openapi.json'],
    ...['-o', out],
    ...['-c', 'openapi-generator.config.yaml'],
  ],
  { stdio: ['ignore', 'ignore', 'inherit'] },
);
if (result.status !== 0) process.exit(result.status ?? 1);

// The generator emits every contract model; keep only those the filtered services reach.
const modelDir = join(out, 'model');
const imports = (file) =>
  [...readFileSync(file, 'utf8').matchAll(/from '(?:\.\.\/model|\.)\/([A-Za-z0-9]+)'/g)].map(
    (match) => match[1],
  );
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
console.log(`Generated client with ${used.size} models.`);
