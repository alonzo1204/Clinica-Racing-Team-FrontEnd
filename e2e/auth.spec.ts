import { expect, Page, test } from '@playwright/test';

/** Simulated responses (e2e/support/gateway.mjs); this is not backend integration. */
const password = 'stub-only-password';

async function signIn(page: Page, path: string, secret = password) {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill('user@example.test');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill(secret);
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const logout = (page: Page) => page.getByRole('button', { name: 'Cerrar sesión' });

test('rejected credentials show a generic error and clear the password', async ({ page }) => {
  await signIn(page, '/admin', 'wrong-password');

  await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos.');
  await expect(page.getByRole('textbox', { name: 'Contraseña' })).toHaveValue('');
  await expect(page.getByText('Ingresa tu contraseña.')).toBeHidden();
});

test('login with keyboard, hardened cookie, reload restore and logout', async ({
  page,
  context,
}) => {
  await page.goto('/admin');
  await expect(page.getByLabel('Correo electrónico')).toBeFocused();
  await page.keyboard.type('user@example.test');
  await page.keyboard.press('Tab');
  await page.keyboard.type(password);
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Administración');
  await expect(page).toHaveURL('/admin');

  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({
    name: '__Host-crt-refresh',
    path: '/',
    secure: true,
    httpOnly: true,
    sameSite: 'Strict',
  });
  const readable = await page.evaluate(async () => ({
    cookie: document.cookie,
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
  }));
  expect(readable).toEqual({ cookie: '', local: 0, session: 0, databases: 0 });

  await page.reload();
  await expect(title(page)).toHaveText('Administración');

  await logout(page).click();
  await expect(title(page)).toHaveText('Acceso administrativo');
  expect(await context.cookies()).toEqual([]);
  await page.goto('/admin');
  await expect(title(page)).toHaveText('Acceso administrativo');
});

test('a signed-in user skips the login page and cannot be redirected outside', async ({ page }) => {
  await signIn(page, '/admin/login?returnUrl=https:%2F%2Fevil.example');
  await expect(page).toHaveURL('/admin');

  await page.goto('/admin/login?returnUrl=%2F%2Fevil.example');
  await expect(page).toHaveURL('/admin');
});

test('admin and customer sessions coexist and close separately', async ({ page, context }) => {
  await signIn(page, '/admin');
  await expect(title(page)).toHaveText('Administración');
  await signIn(page, '/account');
  await expect(page.getByText('Hola, Cliente De Prueba.')).toBeVisible();
  expect(await context.cookies()).toHaveLength(2);

  await logout(page).click();
  await expect(title(page)).toHaveText('Ingresa a tu cuenta');

  await page.goto('/admin');
  await expect(title(page)).toHaveText('Administración');
});

test('tabs restoring at once do not reuse a rotated refresh token', async ({ context, page }) => {
  await signIn(page, '/admin');
  await expect(title(page)).toHaveText('Administración');
  const second = await context.newPage();
  await second.goto('/admin');
  await expect(title(second)).toHaveText('Administración');

  await Promise.all([page.reload(), second.reload()]);
  await expect(title(page)).toHaveText('Administración');
  await expect(title(second)).toHaveText('Administración');

  await logout(page).click();
  await expect(title(second)).toHaveText('Acceso administrativo');
});

test('a revoked cookie on reload leads to login', async ({ page, context }) => {
  await signIn(page, '/account');
  await expect(title(page)).toHaveText('Mi cuenta');
  const [cookie] = await context.cookies();
  await context.addCookies([{ ...cookie, value: 'revoked' } as typeof cookie]);

  await page.reload();

  await expect(title(page)).toHaveText('Ingresa a tu cuenta');
});

test('an outage shows the unavailable page and keeps the session', async ({ page }) => {
  await signIn(page, '/admin');
  await expect(title(page)).toHaveText('Administración');
  await page.route('**/api/v1/admin/auth/refresh', (route) => route.abort());
  await page.reload();
  await expect(title(page)).toHaveText('Servicio temporalmente no disponible');

  await page.unroute('**/api/v1/admin/auth/refresh');
  await page.getByRole('button', { name: 'Reintentar' }).click();

  await expect(title(page)).toHaveText('Administración');
});
