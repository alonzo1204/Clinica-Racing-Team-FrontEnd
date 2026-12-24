import { expect, test } from '@playwright/test';

/** Motorcycle showroom against the stub API (simulated responses, fictitious units). */
test('the list and a unit are server rendered with structured data', async ({ request }) => {
  const list = await (await request.get('/motocicletas')).text();
  expect(list).toContain('Moto de prueba');
  expect(list).toContain('href="https://crt.example.test/motocicletas"');

  const html = await (await request.get('/motocicletas/moto-de-prueba')).text();
  expect(html).toContain('Ficha técnica');
  expect(html).toContain('"@type":"Motorcycle"');
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toContain('"price":"30000.00"');
  expect(html).not.toContain('aggregateRating');
});

test('statuses: published 200, unknown 404', async ({ request }) => {
  expect((await request.get('/motocicletas')).status()).toBe(200);
  expect((await request.get('/motocicletas/moto-de-prueba')).status()).toBe(200);
  expect((await request.get('/motocicletas/no-existe')).status()).toBe(404);
});

test('a unit without price has no offer; filtered lists are not indexed', async ({ request }) => {
  const sold = await (await request.get('/motocicletas/moto-de-prueba-2')).text();
  expect(sold).toContain('Consultar precio');
  expect(sold).not.toContain('"@type":"Offer"');

  const filtered = await (await request.get('/motocicletas?condicion=nueva')).text();
  expect(filtered).toContain('noindex');
  expect(filtered).not.toContain('rel="canonical"');
});

test('the sitemap lists published motorcycles', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml).toContain('https://crt.example.test/motocicletas/moto-de-prueba');
});

test('condition, page and filters live in the URL and survive the detail', async ({ page }) => {
  await page.goto('/motocicletas');
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await expect(page).toHaveURL(/\/motocicletas\?pagina=2$/);
  await expect(page.locator('app-motorcycle-card')).toHaveCount(2);

  await page
    .getByRole('navigation', { name: 'Condición' })
    .getByRole('link', { name: 'Usadas' })
    .click();
  await expect(page).toHaveURL(/\/motocicletas\?condicion=usada$/);
  await page.getByRole('button', { name: 'Filtros', exact: true }).click();
  await page.getByLabel('Segmento').selectOption('naked');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/condicion=usada&segmento=naked/);

  await page.getByRole('link', { name: 'Ver detalle de Moto de prueba', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Moto de prueba');
  await page.getByRole('link', { name: 'Volver al showroom' }).click();
  await expect(page).toHaveURL(/condicion=usada&segmento=naked/);
});

test('gallery, viewer and WhatsApp message of a unit', async ({ page }) => {
  await page.goto('/motocicletas/moto-de-prueba');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Ver imagen 2: Foto lateral' }).click();
  await page.getByRole('button', { name: /Ampliar imagen de/ }).click();
  await expect(page.getByRole('dialog', { name: 'Visor de imágenes' })).toContainText('(2 de 2)');
  await page.keyboard.press('Escape');

  const href = await page
    .getByRole('link', { name: 'Consultar por WhatsApp' })
    .getAttribute('href');
  const message = new URL(href ?? '').searchParams.get('text');
  expect(href).toContain('https://wa.me/51900000000?text=');
  expect(message).toContain('Condición: Usada\nCódigo: MOTO-1');
  expect(message).toContain('https://crt.example.test/motocicletas/moto-de-prueba');
});

test('the home features a motorcycle without asking for the inventory', async ({ page }) => {
  const inventory: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/public/motorcycles')) inventory.push(request.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  await expect(page.locator('#motocicletas app-motorcycle-card')).toHaveCount(1);
  expect(inventory).toEqual([]);
  await page.getByRole('link', { name: 'Ver el showroom' }).click();
  await expect(page).toHaveURL(/\/motocicletas$/);
});

for (const [name, width, height] of [
  ['mobile', 360, 740],
  ['tablet', 768, 1024],
  ['desktop', 1366, 800],
] as const) {
  test(`${name}: showroom screenshots, no sideways scroll`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    for (const [file, path] of [
      ['list', '/motocicletas'],
      ['detail', '/motocicletas/moto-de-prueba'],
    ]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: info.outputPath(`${file}-${name}.png`), fullPage: true });
      await page.screenshot({ path: info.outputPath(`${file}-${name}-first.png`) });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
  });
}
