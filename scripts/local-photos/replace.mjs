// Replaces the sample pictures of motorcycles and services in the LOCAL development database with
// the photographs listed in manifest.json. Run by the owner with `npm start` and the local backend
// up: they sign in themselves in the browser window, so this script never sees the password.
// Old media are kept; backup.json records what each record had.
/* global atob, fetch -- used inside page.evaluate */
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { Buffer } from 'node:buffer';
import { fileURLToPath } from 'node:url';

const SITE = 'http://localhost:4200'; // fixed on purpose: never a remote server
const here = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(readFileSync(join(here, 'manifest.json'), 'utf8'));
const backupFile = join(here, 'backup.json');
const backup = existsSync(backupFile) ? JSON.parse(readFileSync(backupFile, 'utf8')) : {};

async function photo({ file, url }) {
  const path = join(here, file);
  if (!existsSync(path)) {
    if (!url) throw new Error(`Falta ${file}`);
    const reply = await globalThis.fetch(url, {
      headers: { 'User-Agent': 'local-photo-client/1.0' },
    });
    if (!reply.ok) throw new Error(`No se pudo descargar ${file}: ${reply.status}`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, Buffer.from(await reply.arrayBuffer()));
    await sleep(2000);
  }
  return readFileSync(path);
}

if (process.argv.includes('--download')) {
  for (const entry of [...manifest.motorcycle, ...manifest.service]) await photo(entry);
  console.log('Fotos listas.');
  process.exit(0);
}

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();
const login = await context.newPage();
await login.goto(`${SITE}/admin/login`);
console.log('Ingresa con tu usuario administrador en la ventana que se abrió (5 minutos).');
await login.waitForURL((url) => /^\/admin(?!\/login)/.test(url.pathname), { timeout: 300_000 });

// Same origin, without the app: requests carry the browser's own cookie and Origin.
const page = await context.newPage();
await page.goto(`${SITE}/robots.txt`);
await login.close();

let token = null;
async function call(method, path, { json, bytes, type, name } = {}) {
  for (let attempt = 0; attempt < 8; attempt++) {
    if (!token) {
      token = await page.evaluate(async () => {
        const reply = await fetch('/api/v1/admin/auth/refresh', {
          method: 'POST',
          headers: { 'X-CRT-CSRF': '1' },
        });
        return reply.ok ? (await reply.json()).data.accessToken : null;
      });
      if (!token) throw new Error('No se pudo renovar la sesión. Vuelve a ejecutar el script.');
    }
    const reply = await page.evaluate(
      async ({ method, path, token, json, base64, type, name }) => {
        const headers = { Authorization: `Bearer ${token}`, 'X-CRT-CSRF': '1' };
        let body;
        if (json) {
          headers['Content-Type'] = 'application/json';
          body = JSON.stringify(json);
        } else if (base64) {
          headers['Content-Type'] = type;
          headers['X-File-Name'] = name;
          body = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        }
        const r = await fetch('/api/v1/admin' + path, { method, headers, body });
        return {
          status: r.status,
          wait: Number(r.headers.get('retry-after')),
          body: await r.json().catch(() => null),
        };
      },
      { method, path, token, json, type, name, base64: bytes?.toString('base64') },
    );
    if (reply.status === 401) {
      token = null;
    } else if (reply.status === 429) {
      const seconds = reply.wait || 900;
      console.log(`Límite de peticiones del backend: espero ${Math.ceil(seconds / 60)} min…`);
      await sleep((seconds + 2) * 1000);
      token = null;
    } else if (reply.status >= 300) {
      throw new Error(`${method} ${path}: ${reply.status} ${reply.body?.error?.code ?? ''}`);
    } else {
      return reply.body.data;
    }
  }
  throw new Error(`${method} ${path}: sin respuesta válida`);
}

const clean = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const jobs = [];
for (const [kind, label] of [
  ['motorcycle', (item) => item.title],
  ['service', (item) => item.content.name],
]) {
  const entries = manifest[kind];
  for (let number = 1; ; number++) {
    const { items } = await call('GET', `/${kind}s?page=${number}&pageSize=100`);
    for (const item of items) {
      const title = label(item);
      // The longest matching name wins: "Ninja 650" before "Ninja".
      const match = entries
        .filter((e) => ` ${clean(title)} `.includes(` ${clean(e.match)} `))
        .sort((a, b) => b.match.length - a.match.length)[0];
      const images = item.images ?? [];
      if (match && images.length <= 1 && !backup[item.id] && item.status !== 'ARCHIVED') {
        jobs.push({ kind, item, title, match, images });
      }
    }
    if (items.length < 100) break;
  }
}

console.log(jobs.map((j) => `  ${j.title}  ←  ${j.match.file}`).join('\n'));
const ask = createInterface({ input: process.stdin, output: process.stdout });
const answer = jobs.length
  ? await ask.question(`Se cambiará la foto de ${jobs.length} registros. ¿Continuar? (s/n) `)
  : 'n';
ask.close();

let done = 0;
if (answer.trim().toLowerCase() === 's') {
  for (const { kind, item, title, match, images } of jobs) {
    try {
      const media = await call('POST', `/media?purpose=${kind}`, {
        bytes: await photo(match),
        type: `image/${match.file.split('.').pop().replace('jpg', 'jpeg')}`,
        name: basename(match.file),
      });
      await call('PATCH', `/${kind}s/${item.id}`, {
        json: {
          version: item.version,
          images: [{ mediaId: media.id, slot: 'primary', alt: title.slice(0, 200) }],
        },
      });
      backup[item.id] = { kind, title, before: images, after: media.id };
      writeFileSync(backupFile, JSON.stringify(backup, null, 2));
      console.log(`✔ ${++done}/${jobs.length} ${title}`);
    } catch (error) {
      console.log(`✘ ${title}: ${error.message}`);
    }
  }
}
console.log(`Listo: ${done} cambiados.`);
await browser.close();
