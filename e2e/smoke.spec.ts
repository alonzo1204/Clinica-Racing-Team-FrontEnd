import { expect, Page, test } from '@playwright/test';

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // Chromium logs every 401 as a console error; the anonymous refresh is expected.
    if (message.type() === 'error' && !message.text().includes('401')) errors.push(message.text());
  });
  return errors;
}

test('/ renders without page errors, session requests or repeated content reads', async ({
  page,
}) => {
  const errors = collectErrors(page);
  const apiCalls: string[] = [];
  page.on('request', (r) => r.url().includes('/api/') && apiCalls.push(r.url()));

  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Taller de Prueba');
  await page.waitForLoadState('networkidle');
  // Server rendered content travels with the page: only images are requested.
  expect(apiCalls.filter((url) => !url.includes('/public/media/'))).toEqual([]);
  expect(errors).toEqual([]);
});

for (const { path, heading } of [
  { path: '/account', heading: 'Ingresa a tu cuenta' },
  { path: '/admin', heading: 'Acceso administrativo' },
]) {
  test(`${path} redirects to an accessible login`, async ({ page }) => {
    const errors = collectErrors(page);

    await page.goto(path);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page).toHaveURL(`${path}/login?returnUrl=${encodeURIComponent(path)}`);
    await expect(page.getByRole('img', { name: /Clínica Racing Team/ })).toBeVisible();
    await expect(page.getByLabel('Correo electrónico')).toBeFocused();
    expect(errors).toEqual([]);
  });
}

test('public home is server rendered with published content', async ({ request }) => {
  const html = await (await request.get('/')).text();

  expect(html).toContain('Servicio de prueba');
});

for (const path of ['/account', '/account/login', '/admin', '/admin/login']) {
  test(`${path} is client rendered, not indexable and carries no session`, async ({ request }) => {
    const response = await request.get(path);
    const html = await response.text();

    expect(response.headers()['x-robots-tag']).toContain('noindex');
    expect(html).not.toContain('<h1');
    expect(html).not.toContain('accessToken');
    expect(html).not.toContain('ng-state');
  });
}

test('unknown public URL answers 404', async ({ page }) => {
  const response = await page.goto('/no-existe');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada');
});
