import { expect, Page, test } from '@playwright/test';

/** Simulated responses (e2e/support/admin-finance.mjs): no payment is real. */
const purchase = '/admin/finanzas/pagos/00000000-0000-4000-8000-000000000701';

async function signIn(page: Page, path: string, email = 'full@example.test') {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const dialog = (page: Page) => page.getByRole('dialog');

async function choose(page: Page, amount: string) {
  const select = page.getByLabel('Movimiento sin asociar');
  const label = await select.locator('option', { hasText: amount }).innerText();
  await select.selectOption({ label: label.trim() });
  await page.getByLabel('Cómo lo verificaste').selectOption('STATEMENT_CHECKED');
}

async function approve(page: Page) {
  await page.getByRole('button', { name: 'Aprobar pago' }).click();
  await dialog(page).getByRole('button', { name: 'Aprobar pago' }).click();
}

test('finance needs permission', async ({ page }) => {
  await signIn(page, '/admin', 'user@example.test');
  await expect(title(page)).toHaveText('Administración');
  await page.goto(purchase);
  await expect(page).toHaveURL('/admin/forbidden');
});

test('reports PayCap as not connected and reads OCR as unproven', async ({ page }) => {
  await signIn(page, '/admin/finanzas');
  await expect(page.getByText('En espera (no conectado)')).toBeVisible();
  await page.getByRole('link', { name: 'Conciliación y OCR' }).click();
  await expect(page.locator('strong', { hasText: 'Revisión manual' })).toBeVisible();
  await expect(page.getByText('No prueban que el pago exista')).toBeVisible();
});

test('approves once, only with the server confirmation', async ({ page }) => {
  await signIn(page, purchase);
  await page.getByRole('button', { name: 'Ver comprobante' }).click();
  await expect(page.getByAltText('Comprobante enviado por el comprador')).toHaveAttribute(
    'src',
    /^blob:/,
  );

  // A movement of another amount is not approved, whatever the screen shows.
  await choose(page, '19.99');
  await approve(page);
  await expect(page.getByRole('status').filter({ hasText: 'No aprobado' })).toContainText(
    'El importe no coincide',
  );

  const keys: string[] = [];
  await page.route('**/payments/approve', async (route) => {
    keys.push(route.request().postDataJSON().idempotencyKey);
    // The server applies it, but the answer is lost.
    await route.fetch();
    return route.abort();
  });
  await choose(page, '20.00');
  await approve(page);
  await expect(page.getByRole('alert').filter({ hasText: 'No sabemos' })).toBeVisible();
  await expect(page.getByText('Pago confirmado')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aprobar pago' })).toHaveCount(0);
  expect(keys).toHaveLength(1);
});

test('the payment tray fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signIn(page, '/admin/finanzas/excepciones');
  await expect(page.getByText('Sin coincidencia', { exact: true })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('voids a mistyped movement only with a reason and a confirmation', async ({ page }) => {
  await signIn(page, '/admin/finanzas/movimientos');
  // The smaller entry, so the approval test keeps its movement.
  await page.getByRole('button', { name: /Anular movimiento de .*19\.99/ }).click();
  const form = page.getByRole('region', { name: /Anular movimiento de/ });
  await form.getByRole('button', { name: 'Anular movimiento' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Elige el motivo' })).toBeVisible();

  await form.getByLabel('Motivo').selectOption('WRONG_AMOUNT');
  await form.getByLabel(/Explicación/).fill('Importe mal digitado');
  await form.getByRole('button', { name: 'Anular movimiento' }).click();
  await dialog(page).getByRole('button', { name: 'Anular', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Anulado' })).toBeVisible();
});
