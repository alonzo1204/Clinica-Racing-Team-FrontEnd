// Validates the versioned contract snapshot against docs/contracts/contract.lock.json.
import { validate } from '@readme/openapi-parser';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

const raw = await read('docs/contracts/openapi.json');
const lock = JSON.parse(await read('docs/contracts/contract.lock.json'));
const spec = JSON.parse(raw);

const expected = {
  sha256: lock.sha256,
  openapi: lock.openapi,
  apiVersion: lock.apiVersion,
  basePath: lock.basePath,
  securitySchemes: lock.securitySchemes,
};
const actual = {
  sha256: createHash('sha256').update(raw).digest('hex'),
  openapi: spec.openapi,
  apiVersion: spec.info?.version,
  basePath: spec.servers?.[0]?.url,
  securitySchemes: Object.keys(spec.components?.securitySchemes ?? {}).sort(),
};

const drift = Object.keys(expected).filter(
  (key) => JSON.stringify(expected[key]) !== JSON.stringify(actual[key]),
);
if (drift.length) {
  console.error(`Snapshot differs from contract.lock.json: ${drift.join(', ')}`);
  process.exit(1);
}

const result = await validate(spec);
if (!result.valid) {
  console.error(result.errors.slice(0, 20));
  process.exit(1);
}
console.log(
  `OpenAPI ${actual.openapi} valid: ${Object.keys(spec.paths).length} paths, warnings ${result.warnings.length}.`,
);
