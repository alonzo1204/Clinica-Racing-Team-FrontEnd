import { expect, Page, test } from '@playwright/test';

/** Simulated purchases and tickets (e2e/support/checkout.mjs): nothing here is real. */
async function signIn(page: Page) {
  await page.getByLabel('Correo electrónico').fill('customer@example.test');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });

async function login(page: Page) {
  await page.goto('/account/login');
  await signIn(page);
  await expect(title(page)).toHaveText('Mi cuenta');
}

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Mi cuenta' }).getByRole('link', { name }).click();

test('private purchase pages need a session and are not server rendered', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/account/compras')).text();
  expect(html).not.toContain('Mis compras</h1>');
  await page.goto('/account/tickets');
  await expect(page).toHaveURL(/\/account\/login/);
});

test('a customer sees purchases, a detail with tickets, and resends once', async ({ page }) => {
  await login(page);
  await nav(page, 'Compras');
  await page.getByLabel('Estado').selectOption({ label: 'Pago confirmado' });
  await page.getByRole('link', { name: 'Ver detalle' }).first().click();
  await expect(title(page)).toHaveText('Detalle de compra');
  await expect(page.getByText('20.00')).toBeVisible();
  await expect(page.getByText('000101')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver boletos' }).click();
  await expect(page.getByText('000102')).toBeVisible();

  let resends = 0;
  page.on('request', (r) => r.url().endsWith('/resend') && resends++);
  await page.getByRole('button', { name: 'Reenviar aviso' }).dblclick();
  await expect(page.getByRole('status').filter({ hasText: 'Solicitud aceptada' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reenviar aviso' })).toBeDisabled();
  expect(resends).toBe(1);
});

test('tickets are read on demand and a limit is reported', async ({ page }) => {
  await login(page);
  await nav(page, 'Boletos');
  await page.route('**/tickets?*', (route) =>
    route.fulfill({ status: 429, json: { success: false, error: { code: 'X' } } }),
  );
  await page.getByRole('button', { name: 'Ver boletos' }).first().click();
  await expect(
    page.getByRole('alert').filter({ hasText: /solicitudes|intentos|Espera/i }),
  ).toBeVisible();
  await page.unroute('**/tickets?*');
  await page.getByRole('button', { name: 'Ver boletos' }).first().click();
  await expect(page.getByText('000101')).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('a guest purchase is claimed with two proofs', async ({ page }) => {
  await page.goto('/sorteos/sorteo-de-prueba/comprar');
  await page.getByLabel('Cantidad de boletos').fill('1');
  await page.getByLabel('Nombres').fill('Invitada');
  await page.getByLabel('Apellidos').fill('De Prueba');
  await page.getByLabel('Correo electrónico').fill('customer@example.test');
  await page.getByLabel('He leído y acepto').check();
  await page.getByRole('button', { name: 'Confirmar compra' }).click();
  const code = await page.locator('.code').first().innerText();

  await login(page);
  await page.getByRole('link', { name: 'Agregar una compra hecha sin cuenta' }).click();
  await page.getByLabel('Código de compra').fill(code);
  await page.getByRole('button', { name: 'Enviar primer código' }).click();
  await page.getByLabel('Primer código').fill('123456');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Segundo código').fill('000000');
  await page.getByRole('button', { name: 'Agregar a mi cuenta' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'no es válido' })).toBeVisible();
  await page.getByLabel('Segundo código').fill('654321');
  await page.getByRole('button', { name: 'Agregar a mi cuenta' }).click();
  await page.getByRole('link', { name: 'Ver la compra' }).click();
  await expect(page.getByText(code)).toBeVisible();
  await page.getByText('Pago pendiente').waitFor();
  const kept = await page.evaluate(
    () => location.href + JSON.stringify(localStorage) + JSON.stringify(sessionStorage),
  );
  expect(kept).not.toContain('Purchase ');
});

test('signing in from a checkout returns to it', async ({ page }) => {
  await page.goto('/sorteos/sorteo-de-prueba/comprar');
  await page.getByRole('link', { name: 'ingresa' }).click();
  await expect(title(page)).toHaveText('Ingresa a tu cuenta');
  await signIn(page);
  await expect(page).toHaveURL(/\/sorteos\/sorteo-de-prueba\/comprar$/);
});
