import { expect, test } from '@playwright/test';

const areas = [
  { path: '/', heading: 'Clínica Racing Team' },
  { path: '/account', heading: 'Mi cuenta' },
  { path: '/admin', heading: 'Administración' },
];

for (const { path, heading } of areas) {
  test(`${path} renders without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page.getByRole('img', { name: /Clínica Racing Team/ })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('public home is prerendered', async ({ request }) => {
  const html = await (await request.get('/')).text();

  expect(html).toContain('Sitio en construcción');
});

for (const path of ['/account', '/admin']) {
  test(`${path} is client rendered and not indexable`, async ({ request }) => {
    const response = await request.get(path);

    expect(response.headers()['x-robots-tag']).toContain('noindex');
    expect(await response.text()).not.toContain('<h1');
  });
}

test('unknown public URL answers 404', async ({ page }) => {
  const response = await page.goto('/no-existe');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada');
});
