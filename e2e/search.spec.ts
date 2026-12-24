import { expect, test } from '@playwright/test';

/** Smart search and promotions against the stub API (simulated responses, fictitious data). */
const trigger = 'header a[href="/buscar"]';

test('search results are not indexed and the server asks for nothing', async ({ request }) => {
  const response = await request.get('/buscar?q=prueba');
  const html = await response.text();

  expect(response.headers()['x-robots-tag']).toBe('noindex');
  expect(html).toContain('noindex');
  expect(html).not.toContain('rel="canonical"');
  expect(html).not.toContain('Producto de prueba');
});

test('the panel suggests by domain and opens a result with the keyboard', async ({ page }) => {
  await page.goto('/contacto');
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Control+k');
  const field = page.getByRole('combobox');
  await expect(field).toBeFocused();

  await field.fill('prueba');
  await expect(page.getByRole('option').first()).toBeVisible();
  await expect(page.getByRole('group', { name: 'Servicios' })).toBeVisible();
  await field.press('ArrowDown');
  await field.press('Enter');

  await expect(page).toHaveURL(/\/productos\/producto-de-prueba$/);
  await expect(page.getByRole('dialog', { name: 'Buscar' })).toBeHidden();
});

test('on a phone the panel fills the screen and leads to all the results', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/contacto');
  await page.waitForLoadState('networkidle');
  await page.locator(trigger).click();
  const dialog = page.getByRole('dialog', { name: 'Buscar' });
  expect((await dialog.boundingBox())?.width).toBe(375);

  await page.getByRole('combobox').fill('prueba');
  await page.getByRole('link', { name: /Ver todos los resultados/ }).click();
  await expect(page).toHaveURL(/\/buscar\?q=prueba$/);
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  await expect(page.locator('app-motorcycle-card')).toHaveCount(1);
});

test('Escape closes the panel and returns the focus', async ({ page }) => {
  await page.goto('/contacto');
  await page.waitForLoadState('networkidle');
  await page.locator(trigger).click();
  await page.getByRole('combobox').press('Escape');

  await expect(page.getByRole('dialog', { name: 'Buscar' })).toBeHidden();
  await expect(page.locator(trigger)).toBeFocused();
});

test('promotions are server rendered with validity and breadcrumbs', async ({ request }) => {
  const html = await (await request.get('/promociones')).text();

  expect(html).toContain('Campaña de prueba');
  expect(html).toContain('Termina el');
  expect(html).not.toContain('Quedan ');
  expect(html).toContain('href="https://crt.example.test/promociones"');
  expect(html).toContain('"@type":"BreadcrumbList"');
});

test('a campaign counts down and a discounted product shows its saving', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/promociones');
  await expect(page.getByRole('timer')).toContainText('Quedan');

  await page.goto('/productos/producto-de-prueba-3');
  await expect(page.locator('.price--large')).toContainText('80.00');
  await expect(page.getByText(/Ahorras .*-20%/)).toBeVisible();
  await expect(page.getByRole('timer')).toContainText('Quedan');
  expect(errors.filter((text) => /NG0?5\d\d|hydrat/i.test(text))).toEqual([]);
});
