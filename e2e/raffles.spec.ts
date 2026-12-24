import { expect, test } from '@playwright/test';

/** Raffle publications against the stub (simulated responses, fictitious content). */
test('the list and detail are server rendered with their own head', async ({ request }) => {
  for (const [path, text] of [
    ['/sorteos', 'Sorteo de prueba'],
    ['/sorteos/sorteo-de-prueba', 'Moto de premio ficticia'],
  ]) {
    const response = await request.get(path);
    const html = await response.text();
    expect(response.status(), path).toBe(200);
    expect(html).toContain(text);
    expect(html).toContain(`<link rel="canonical" href="https://crt.example.test${path}">`);
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).not.toContain('noindex');
  }
  expect((await request.get('/sorteos/no-existe')).status()).toBe(404);
});

test('an open raffle shows published data and offers no purchase', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/sorteos');
  await page.getByRole('link', { name: 'Sorteo de prueba' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sorteo de prueba');
  await expect(page.getByRole('timer')).toContainText('Quedan 4 d');
  await expect(
    page.getByText('La compra de boletos en línea aún no está disponible.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /comprar|participar/i })).toHaveCount(0);
  await expect(page.getByText('Bases de prueba')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Resultados publicados' })).toHaveCount(0);
  await expect(
    page.locator('article').getByText(/quedan \d+ boletos|boletos vendidos|\d+ ?%/i),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a finished raffle shows only the winning numbers', async ({ page }) => {
  await page.goto('/sorteos/sorteo-finalizado');

  await expect(page.getByText('Número ganador 000123')).toBeVisible();
  await expect(page.getByText('Premio 1: Moto de premio ficticia')).toBeVisible();
  await expect(page.getByText('resultado externo')).toBeVisible();
  await expect(page.getByText('NO-DEBE-VERSE')).toHaveCount(0);
});

test('filters by the states the API supports and reports an empty result', async ({ page }) => {
  await page.goto('/sorteos');
  await page.getByRole('link', { name: 'Próximos' }).click();
  await expect(page).toHaveURL(/estado=SCHEDULED/);
  await expect(page.getByText('No hay sorteos para mostrar')).toBeVisible();
});

test('is reachable from the home page and fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Todos los sorteos' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sorteos');
  for (const path of ['/sorteos', '/sorteos/sorteo-de-prueba', '/sorteos/sorteo-finalizado']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      path,
    ).toBe(true);
  }
});
