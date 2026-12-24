import { expect, test } from '@playwright/test';

const realms = [
  {
    name: 'admin',
    path: '/admin',
    cookie: '__Host-crt-refresh',
    home: 'Administración',
    login: 'Acceso administrativo',
    email: process.env['CRT_ADMIN_EMAIL'],
    password: process.env['CRT_ADMIN_PASSWORD'],
  },
  {
    name: 'customer',
    path: '/account',
    cookie: '__Host-crt-customer-refresh',
    home: 'Mi cuenta',
    login: 'Ingresa a tu cuenta',
    email: process.env['CRT_CUSTOMER_EMAIL'],
    password: process.env['CRT_CUSTOMER_PASSWORD'],
  },
];

for (const realm of realms) {
  test(`${realm.name}: login, cookie, restore and logout`, async ({ page, context }) => {
    test.skip(!realm.email || !realm.password, `No ${realm.name} test credentials provided`);

    await page.goto(realm.path);
    await page.getByLabel('Correo electrónico').fill(realm.email ?? '');
    await page.getByRole('textbox', { name: 'Contraseña' }).fill(realm.password ?? '');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toHaveText(realm.home);

    const cookie = (await context.cookies()).find((c) => c.name === realm.cookie);
    expect(cookie).toMatchObject({ path: '/', secure: true, httpOnly: true, sameSite: 'Strict' });

    await page.reload();
    await expect(title).toHaveText(realm.home);

    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(title).toHaveText(realm.login);
    expect((await context.cookies()).some((c) => c.name === realm.cookie)).toBe(false);
  });
}
