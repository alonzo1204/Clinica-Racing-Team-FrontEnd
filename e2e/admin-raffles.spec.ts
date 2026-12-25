import { expect, Page, test } from '@playwright/test';

/** Simulated responses (e2e/support/admin-raffles.mjs): no raffle is created or drawn. */
const id = (suffix: string) => `00000000-0000-4000-8000-0000000006${suffix}`;

async function signIn(page: Page, path: string, email = 'full@example.test') {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const dialog = (page: Page) => page.getByRole('dialog');

test('raffles need permission', async ({ page }) => {
  await signIn(page, '/admin', 'user@example.test');
  await expect(title(page)).toHaveText('Administración');
  await page.goto('/admin/raffles');
  await expect(page).toHaveURL('/admin/forbidden');
});

test('a published raffle keeps its commercial terms frozen', async ({ page }) => {
  await signIn(page, `/admin/raffles/${id('02')}`);
  await expect(title(page)).toHaveText('Editar sorteo');
  await expect(page.getByLabel('Precio por boleto *')).toBeDisabled();
  await page.getByLabel('Nombre *').fill('Nombre corregido');
  const request = page.waitForRequest((r) => r.method() === 'PATCH');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  const body = (await request).postDataJSON();
  expect(body.name).toBe('Nombre corregido');
  for (const key of ['unitPrice', 'capacity', 'drawAt', 'winnerMode', 'code']) {
    expect(body).not.toHaveProperty(key);
  }
  await expect(page.getByRole('status').filter({ hasText: 'Cambios guardados.' })).toBeVisible();
});

test('adds a prize to a draft', async ({ page }) => {
  await signIn(page, `/admin/raffles/${id('01')}/premios`);
  await page.getByLabel('Nombre *').fill('Premio de prueba');
  await page.getByLabel('Descripción *').fill('Descripción');
  await page.getByLabel('Condiciones de entrega *').fill('Condiciones');
  await page.getByLabel('Orden (1 es el principal) *').fill('1');
  await page.getByRole('button', { name: 'Añadir premio' }).click();
  await expect(page.getByText('1. Premio de prueba')).toBeVisible();
});

test('pausing is confirmed and sent once', async ({ page }) => {
  await signIn(page, `/admin/raffles/${id('02')}/estado`);
  let calls = 0;
  page.on('request', (r) => r.url().endsWith('/pause') && calls++);
  await page.getByRole('button', { name: 'Pausar venta' }).click();
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog(page)).toBeHidden();
  expect(calls).toBe(0);
  await page.getByRole('button', { name: 'Pausar venta' }).click();
  await dialog(page).getByRole('button', { name: 'Pausar venta' }).click();
  await expect(page.getByRole('button', { name: 'Reanudar venta' })).toBeVisible();
  expect(calls).toBe(1);
});

test('a lost draw answer is never repeated and the server result is shown', async ({ page }) => {
  await signIn(page, `/admin/raffles/${id('03')}/estado`);
  let draws = 0;
  await page.route('**/closing/draw', async (route) => {
    draws++;
    await route.fetch();
    return route.abort();
  });
  await page.getByRole('button', { name: 'Sortear ganador' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'motivo' })).toBeVisible();
  await page.getByLabel('Motivo (queda en la auditoría)').fill('Acto de prueba');
  await page.getByRole('button', { name: 'Sortear ganador' }).click();
  await dialog(page).getByRole('button', { name: 'Sortear ganador' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'No sabemos' })).toBeVisible();
  await expect(page.getByText('000042')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sortear ganador' })).toHaveCount(0);
  expect(draws).toBe(1);
});

test('participation is read only, private and fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signIn(page, `/admin/raffles/${id('02')}/participacion`);
  await expect(page.getByText('codigo-de-prueba')).toBeVisible();
  await expect(page.getByText('Persona De Prueba')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver nombre' }).click();
  await expect(page.getByText('Persona De Prueba')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
