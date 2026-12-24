import { expect, test } from '@playwright/test';

/** Product catalogue against the stub API (simulated responses, fictitious products). */
test('product data is server rendered with structured data and no rating', async ({ request }) => {
  const html = await (await request.get('/productos/producto-de-prueba')).text();

  expect(html).toContain('TEST-1');
  expect(html).toContain('"@type":"Product"');
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toContain('"price":"100.00"');
  expect(html).not.toContain('aggregateRating');
});

test('a product without a published price has no offer', async ({ request }) => {
  const html = await (await request.get('/productos/producto-de-prueba-2')).text();

  expect(html).toContain('Consultar precio');
  expect(html).toContain('"@type":"Product"');
  expect(html).not.toContain('"@type":"Offer"');
});

test('filtered lists are not indexable; plain pages are canonical', async ({ request }) => {
  const filtered = await (await request.get('/productos?disponibilidad=agotado')).text();
  expect(filtered).toContain('noindex');
  expect(filtered).not.toContain('rel="canonical"');

  const second = await (await request.get('/productos?pagina=2')).text();
  expect(second).toContain('href="https://crt.example.test/productos?pagina=2"');
});

test('an API failure is reported as unavailable, not as missing', async ({ page }) => {
  await page.goto('/contacto');
  await page.waitForLoadState('networkidle');
  await page.route('**/api/v1/public/products?*', (route) => route.fulfill({ status: 500 }));
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Productos' })
    .click();

  await expect(page.getByRole('alert')).toContainText('no está disponible');
});

test('filters and page live in the URL and survive a visit to a product', async ({ page }) => {
  await page.goto('/productos');
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await expect(page).toHaveURL(/\/productos\?pagina=2$/);
  await expect(page.locator('app-product-card')).toHaveCount(2);

  await page.getByLabel('Buscar en el catálogo').fill('prueba');
  await page.getByLabel('Disponibilidad').selectOption('disponible');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/\/productos\?q=prueba&disponibilidad=disponible$/);

  await page.getByRole('link', { name: 'Ver detalle de Producto de prueba', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Producto de prueba');
  await page.getByRole('link', { name: 'Volver al catálogo' }).click();

  await expect(page).toHaveURL(/q=prueba&disponibilidad=disponible/);
  await expect(page.getByLabel('Buscar en el catálogo')).toHaveValue('prueba');
});

test('the gallery changes the main image and opens the viewer', async ({ page }) => {
  await page.goto('/productos/producto-de-prueba');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Ver imagen 2: Foto lateral' }).click();
  const main = page.getByRole('button', { name: /Ampliar imagen de/ });
  await expect(main.getByRole('img')).toHaveAttribute('alt', 'Foto lateral');

  await main.click();
  const viewer = page.getByRole('dialog', { name: 'Visor de imágenes' });
  await expect(viewer).toContainText('(2 de 2)');
  await page.keyboard.press('Escape');
  await expect(main).toBeFocused();
});

test('WhatsApp enquiries name the product and its public address', async ({ page }) => {
  await page.goto('/productos/producto-de-prueba');

  const href = await page
    .getByRole('link', { name: 'Consultar por WhatsApp' })
    .getAttribute('href');
  const message = new URL(href ?? '').searchParams.get('text');
  expect(href).toContain('https://wa.me/51900000000?text=');
  expect(message).toContain('Marca: Marca de prueba\nSKU: TEST-1');
  expect(message).toContain('https://crt.example.test/productos/producto-de-prueba');
});

test('the home shows the featured product without asking for the catalogue', async ({ page }) => {
  const catalogue: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/public/products')) catalogue.push(request.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  await expect(page.locator('#productos app-product-card')).toHaveCount(1);
  expect(catalogue).toEqual([]);
});

test('mobile: filters fold away and the enquiry stays within reach', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/productos');
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel('Buscar en el catálogo')).toBeHidden();
  await page.getByRole('button', { name: 'Filtros' }).click();
  await expect(page.getByLabel('Buscar en el catálogo')).toBeVisible();

  await page.goto('/productos/producto-de-prueba');
  const enquiry = page.getByRole('link', { name: 'Consultar por WhatsApp' });
  await expect(enquiry).toBeInViewport();
});

for (const [width, height] of [
  [360, 740],
  [768, 1024],
]) {
  test(`${width}px: the enquiry bar does not hide the product name on arrival`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto('/productos/producto-de-prueba');
    await page.waitForLoadState('networkidle');
    const name = await page.getByRole('heading', { level: 1 }).boundingBox();
    const bar = await page.locator('.buy').boundingBox();

    await page.screenshot({ path: info.outputPath(`first-view-${width}.png`) });
    expect((name?.y ?? height) + (name?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
  });
}

for (const [name, width, height] of [
  ['mobile', 360, 740],
  ['tablet', 768, 1024],
  ['desktop', 1366, 800],
] as const) {
  test(`${name}: catalogue screenshots`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    for (const [file, path] of [
      ['list', '/productos'],
      ['detail', '/productos/producto-de-prueba'],
    ]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: info.outputPath(`${file}-${name}.png`), fullPage: true });
    }
  });
}
