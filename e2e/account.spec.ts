import { expect, Page, test } from '@playwright/test';

/** Simulated responses (e2e/support/gateway.mjs); this is not backend integration. */
const password = 'stub-only-password';
const code = '123456';

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const alert = (page: Page, text: string | RegExp) =>
  page.getByRole('alert').filter({ hasText: text });

async function signIn(page: Page) {
  await page.goto('/account/login');
  await page.getByLabel('Correo electrónico').fill('customer@example.test');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(title(page)).toHaveText('Mi cuenta');
}

/** Nothing secret may stay in the address or in browser storage. */
async function expectNoLeak(page: Page, ...secrets: string[]) {
  const stored = await page.evaluate(
    () => location.href + JSON.stringify(localStorage) + JSON.stringify(sessionStorage),
  );
  for (const secret of secrets) expect(stored).not.toContain(secret);
}

test('registers in two steps and never leaks the code or password', async ({ page }) => {
  await page.goto('/account/login');
  await page.getByRole('link', { name: 'Crear una cuenta' }).click();
  await expect(title(page)).toHaveText('Crear cuenta');
  await page.getByLabel('Correo electrónico').fill('nueva@example.test');
  await page.getByRole('button', { name: 'Enviarme el código' }).click();
  await expect(page.getByRole('status')).toContainText('puede usarse');
  await expect(page.getByRole('button', { name: 'Pedir otro código' })).toBeDisabled();

  await page.getByLabel('Código recibido').fill('000 000');
  await page.getByLabel('Nombres').fill('Ana');
  await page.getByLabel('Apellidos').fill('Prueba');
  await page.getByLabel('Documento (opcional)').selectOption('DNI');
  await page.getByLabel('Número de documento').fill('123');
  await page.getByLabel('Contraseña (mínimo 12 caracteres)').fill('clave-muy-segura-1');
  await page.getByLabel('Repite la contraseña').fill('clave-muy-segura-1');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Revisa el número de documento.')).toBeVisible();

  await page.getByLabel('Número de documento').fill('12345678');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(alert(page, 'No se pudo activar')).toBeVisible();

  await page.getByLabel('Código recibido').fill('123 456');
  const request = page.waitForRequest('**/customer/auth/activate');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  const sent = await request;
  expect(sent.headers()['authorization']).toBeUndefined();
  expect(sent.headers()['x-crt-csrf']).toBe('1');
  expect(sent.postDataJSON()).toEqual({
    channel: 'EMAIL_OTP',
    proof: code,
    password: 'clave-muy-segura-1',
    profile: {
      email: 'nueva@example.test',
      firstName: 'Ana',
      lastName: 'Prueba',
      country: 'PE',
      documentType: 'DNI',
      documentNumber: '12345678',
    },
  });
  await expect(page.getByText('Tu cuenta está creada.')).toBeVisible();
  await expectNoLeak(page, code, 'clave-muy-segura-1');
});

test('recovers the password with a code', async ({ page }) => {
  await page.goto('/account/recuperar');
  await page.getByLabel('Correo electrónico').fill('customer@example.test');
  await page.getByRole('button', { name: 'Enviarme el código' }).click();
  await page.getByLabel('Código recibido').fill(code);
  await page.getByLabel('Contraseña nueva').fill('otra-clave-segura');
  await page.getByLabel('Repite la contraseña').fill('otra-clave-segura');
  await page.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(page.getByText('Contraseña actualizada.')).toBeVisible();
});

test('explains a rate limit', async ({ page }) => {
  await page.route('**/customer/auth/forgot', (route) =>
    route.fulfill({ status: 429, json: { success: false, error: { code: 'X' } } }),
  );
  await page.goto('/account/recuperar');
  await page.getByLabel('Correo electrónico').fill('customer@example.test');
  await page.getByRole('button', { name: 'Enviarme el código' }).click();
  await expect(alert(page, 'Demasiados intentos')).toBeVisible();
});

test('verifies the email, keeping the session after a wrong code', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Verificación', exact: true }).click();
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await page.getByLabel('Código recibido').fill('000000');
  await page.getByRole('button', { name: 'Confirmar código' }).click();
  await expect(alert(page, 'No se pudo completar')).toBeVisible();

  await page.getByLabel('Código recibido').fill(code);
  await page.getByRole('button', { name: 'Confirmar código' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'completada' })).toBeVisible();
  await expect(title(page)).toHaveText('Verificación y contacto');
});

test('changing the password signs out and asks to sign in again', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Seguridad' }).click();
  await page.getByLabel('Contraseña actual').fill('no-es-la-clave');
  await page.getByLabel('Contraseña nueva (mínimo 12 caracteres)').fill('otra-clave-segura');
  await page.getByLabel('Repite la contraseña nueva').fill('otra-clave-segura');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(alert(page, 'no es correcta')).toBeVisible();

  await page.getByLabel('Contraseña actual').fill(password);
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(title(page)).toHaveText('Ingresa a tu cuenta');
  await expect(page.getByText('Cambio guardado.')).toBeVisible();
  await page.goto('/account/seguridad');
  await expect(title(page)).toHaveText('Ingresa a tu cuenta');
});

test('account screens fit a phone and offer no unsupported social login', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/account/login', '/account/registro', '/account/recuperar']) {
    await page.goto(path);
    await expect(title(page)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      path,
    ).toBe(true);
    await expect(page.getByRole('button', { name: /Google|Facebook|Apple/ })).toHaveCount(0);
  }
});
