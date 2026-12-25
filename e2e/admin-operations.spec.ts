import { expect, Page, test } from '@playwright/test';

/** Simulated responses (e2e/support/admin-operations.mjs): nothing runs or is sent. */
async function signIn(page: Page, path: string, email = 'full@example.test') {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const dialog = (page: Page) => page.getByRole('dialog');

test('operations need permission', async ({ page }) => {
  await signIn(page, '/admin', 'user@example.test');
  await expect(title(page)).toHaveText('Administración');
  for (const path of ['/admin/automation', '/admin/analytics', '/admin/notificaciones']) {
    await page.goto(path);
    await expect(page).toHaveURL('/admin/forbidden');
  }
});

test('sensitive processes cannot be run or retried, and payloads are not shown', async ({
  page,
}) => {
  await signIn(page, '/admin/automation');
  await expect(page.getByText('ERROR_DE_PRUEBA')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Ejecutar ahora' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(1);
  await expect(page.getByText('no-debe-verse')).toHaveCount(0);

  await page.getByRole('button', { name: 'Pausar' }).first().click();
  await expect(page.getByRole('alert').filter({ hasText: 'motivo' })).toBeVisible();
  await page.getByLabel('Motivo de la orden').fill('Prueba de pausa');
  await page.getByRole('button', { name: 'Pausar' }).first().click();
  await dialog(page).getByRole('button', { name: 'Pausar' }).click();
  await expect(page.getByRole('button', { name: 'Reanudar' })).toBeVisible();
});

test('health is never assumed', async ({ page }) => {
  await signIn(page, '/admin/automation/monitoreo');
  await expect(page.getByText('telegram: No configurado')).toBeVisible();
  await expect(page.getByText('paycap: Desconocido')).toBeVisible();
  await expect(page.getByText('uno: Sin señales recientes')).toBeVisible();
});

test('a sent notice is not a delivered one, and only failures are retried', async ({ page }) => {
  await signIn(page, '/admin/notificaciones');
  await expect(
    page.getByRole('listitem').filter({ hasText: 'entrega no confirmada' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reintentar envío' })).toHaveCount(1);
});

test('analytics follow the period and fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signIn(page, '/admin/analytics');
  const row = page.getByRole('row', { name: /Vistas de productos/ });
  await expect(row).toContainText('30');
  await page.getByLabel('Periodo').selectOption('7');
  await expect(row).toContainText('7');
  await expect(page.getByText('No son ventas ni ingresos')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
