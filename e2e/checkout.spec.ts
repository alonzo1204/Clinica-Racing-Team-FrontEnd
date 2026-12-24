import { expect, Page, test } from '@playwright/test';

/** Simulated checkout (e2e/support/checkout.mjs): no real purchase or payment exists. */
const checkout = '/sorteos/sorteo-de-prueba/comprar';
const image = {
  name: 'comprobante.png',
  mimeType: 'image/png',
  buffer: Buffer.from('89504e470d0a1a0a', 'hex'),
};

async function fillGuest(page: Page, units = '2') {
  await page.goto(checkout);
  await page.getByLabel('Cantidad de boletos').fill(units);
  await page.getByLabel('Nombres').fill('Invitada');
  await page.getByLabel('Apellidos').fill('De Prueba');
  await page.getByLabel('Correo electrónico').fill('invitada@example.test');
  await page.getByLabel('He leído y acepto').check();
}

const confirm = (page: Page) => page.getByRole('button', { name: 'Confirmar compra' }).click();
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name });

async function payReceipt(page: Page) {
  await page.getByLabel('Medio con el que pagaste').selectOption({ label: 'Billetera de prueba' });
  await page.getByLabel('Número de operación').fill('OP-123');
  await page.getByLabel('Fecha y hora del pago').fill('2026-01-01T10:00');
  await page.getByLabel('Imagen del comprobante').setInputFiles(image);
  await page.getByRole('button', { name: 'Enviar comprobante' }).click();
}

async function storageAndUrl(page: Page) {
  return page.evaluate(
    () => location.href + JSON.stringify(localStorage) + JSON.stringify(sessionStorage),
  );
}

test('a guest buys, pays with a receipt and later tracks the purchase', async ({ page }) => {
  await fillGuest(page);
  await expect(page.getByText('Total estimado')).toContainText('20.00');
  const order = page.waitForRequest('**/purchases');
  await confirm(page);
  const sent = await order;
  expect(sent.headers()['authorization']).toMatch(/^Guest /);
  expect(sent.postDataJSON()).toMatchObject({ units: 2, accepted: true });
  expect(Object.keys(sent.postDataJSON())).not.toContain('total');

  await expect(heading(page, 'Reserva registrada, pago pendiente')).toBeVisible();
  const code = await page.locator('.code').first().innerText();
  await payReceipt(page);
  await expect(heading(page, 'Comprobante recibido, pago en revisión')).toBeVisible();
  await expect(page.getByText('Pago confirmado')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Tus números' })).toHaveCount(0);
  const kept = await storageAndUrl(page);
  for (const secret of ['Guest ', 'invitada@example.test', code])
    expect(kept).not.toContain(secret);

  await page.getByRole('link', { name: 'consultar tu compra' }).click();
  await page.getByLabel('Código de compra').fill(code);
  await page.getByRole('button', { name: 'Enviar verificación' }).click();
  await page.getByLabel('Código recibido').fill('000000');
  await page.getByRole('button', { name: 'Ver mi compra' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'no es válido' })).toBeVisible();
  await page.getByLabel('Código recibido').fill('123456');
  await page.getByRole('button', { name: 'Ver mi compra' }).click();
  await expect(heading(page, 'Comprobante recibido, pago en revisión')).toBeVisible();
});

test('a lost answer never creates a second purchase', async ({ page }) => {
  const keys: string[] = [];
  const ids: string[] = [];
  await page.route('**/purchases', async (route) => {
    keys.push(route.request().postDataJSON().idempotencyKey);
    if (keys.length === 2) {
      return route.fulfill({ status: 429, json: { success: false, error: { code: 'X' } } });
    }
    const response = await route.fetch();
    ids.push((await response.json()).data.id);
    // The server registered it, but the answer never arrives the first time.
    return keys.length === 1 ? route.abort() : route.fulfill({ response });
  });
  await fillGuest(page);
  await confirm(page);
  await expect(page.getByRole('alert').filter({ hasText: 'No sabemos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toHaveCount(0);
  expect(keys).toHaveLength(1);

  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Aún no sabemos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(heading(page, 'Reserva registrada, pago pendiente')).toBeVisible();
  expect(new Set(keys).size).toBe(1);
  expect(ids).toHaveLength(2);
  expect(ids[1]).toBe(ids[0]);
});

test('a double click sends one order, and a conflict sends nothing twice', async ({ page }) => {
  let orders = 0;
  page.on('request', (request) => request.url().endsWith('/purchases') && orders++);
  await fillGuest(page, '5');
  await page.getByRole('button', { name: 'Confirmar compra' }).dblclick();
  await expect(page.getByRole('alert').filter({ hasText: 'no se registró' })).toBeVisible();
  expect(orders).toBe(1);
});

test('refuses a file that is not an image', async ({ page }) => {
  await fillGuest(page);
  await confirm(page);
  await page
    .getByLabel('Imagen del comprobante')
    .setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') });
  await expect(page.getByRole('alert').filter({ hasText: 'JPG, PNG o WebP' })).toBeVisible();
});

test('a signed in customer buys with their session and can resume', async ({ page }) => {
  await page.goto('/account/login');
  await page.getByLabel('Correo electrónico').fill('customer@example.test');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi cuenta');

  await page.goto(checkout);
  await expect(page.getByText('Participas como')).toContainText('Cliente De Prueba');
  await expect(page.getByLabel('Nombres')).toHaveCount(0);
  await page.getByLabel('He leído y acepto').check();
  const order = page.waitForRequest('**/purchases');
  await confirm(page);
  const sent = await order;
  expect(sent.headers()['authorization']).toMatch(/^Bearer /);
  expect(sent.postDataJSON().guest).toBeUndefined();
  await expect(heading(page, 'Reserva registrada, pago pendiente')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Ver si tengo una compra pendiente' }).click();
  await expect(heading(page, 'Reserva registrada, pago pendiente')).toBeVisible();
});

test('the checkout is private: noindex, not server rendered, and fits a phone', async ({
  page,
  request,
}) => {
  const response = await request.get(checkout);
  expect(response.headers()['x-robots-tag']).toContain('noindex');
  expect(await response.text()).not.toContain('Tus datos');

  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of [checkout, '/seguimiento']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByLabel(/Cantidad|Código de compra/)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      path,
    ).toBe(true);
  }
});

test('shows rejection, confirmation and numbers only as the server reports them', async ({
  page,
}) => {
  await fillGuest(page);
  await confirm(page);
  await expect(heading(page, 'Reserva registrada, pago pendiente')).toBeVisible();

  let status = 'PAYMENT_REJECTED';
  await page.route(/\/customer\/purchases\/[\w-]+$/, async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    Object.assign(body.data, {
      status,
      attempts: [{ status: 'REJECTED', reason: 'AMOUNT_MISMATCH' }],
    });
    await route.fulfill({ response, json: body });
  });
  await page.route('**/tickets?*', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: { status: 'CONFIRMED', units: 2, event: 'x', tickets: [{ code: '000777' }] },
      },
    }),
  );

  await page.getByRole('button', { name: 'Actualizar estado' }).click();
  await expect(heading(page, 'Pago rechazado')).toBeVisible();
  await expect(page.getByText('El monto no coincide.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar comprobante' })).toBeVisible();

  status = 'CONFIRMED';
  await page.getByRole('button', { name: 'Actualizar estado' }).click();
  await expect(heading(page, 'Pago confirmado')).toBeVisible();
  await expect(page.getByText('000777')).toBeVisible();
});

test('a raffle that no longer admits purchases offers no form', async ({ page }) => {
  await page.goto('/sorteos/sorteo-finalizado/comprar');

  await expect(page.getByText('La compra en línea no está disponible')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toHaveCount(0);
});
