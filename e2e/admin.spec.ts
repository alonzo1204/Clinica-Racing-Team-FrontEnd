import { expect, Page, test } from '@playwright/test';

/** Simulated responses (e2e/support/admin.mjs); this is not backend integration. */
async function signIn(page: Page, path: string, email = 'full@example.test') {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const menu = (page: Page) => page.getByRole('navigation', { name: 'Administración' });
const dialog = (page: Page) => page.getByRole('dialog');

async function fillService(page: Page, name: string) {
  await page.getByRole('link', { name: 'Crear servicio' }).click();
  await page.getByLabel('Nombre *').fill(name);
  await page.getByLabel('Resumen *').fill('Resumen de prueba');
  await page.getByLabel('Descripción *', { exact: true }).fill('Descripción de prueba');
  await page.getByLabel('Precio *').selectOption('CONSULT');
}

test('menu and routes follow the permissions of the account', async ({ page }) => {
  await signIn(page, '/admin', 'user@example.test');
  await expect(title(page)).toHaveText('Administración');
  await expect(page.getByText('no tiene permisos sobre ningún módulo')).toBeVisible();
  await expect(menu(page).getByRole('link')).toHaveCount(1);

  for (const path of ['/admin/catalogo/productos', '/admin/multimedia', '/admin/configuracion']) {
    await page.goto(path);
    await expect(page).toHaveURL('/admin/forbidden');
  }
});

test('creates, edits, publishes and archives a service', async ({ page }) => {
  await signIn(page, '/admin/contenido/servicios');
  await expect(title(page)).toHaveText('Servicios');

  await fillService(page, 'Afinamiento e2e');
  const request = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/admin/'));
  await page.getByRole('button', { name: 'Crear', exact: true }).click();
  const sent = await request;
  expect(sent.headers()['x-crt-csrf']).toBe('1');
  expect(sent.postDataJSON()).toEqual({
    content: {
      name: 'Afinamiento e2e',
      summary: 'Resumen de prueba',
      description: 'Descripción de prueba',
      benefits: [],
      priceMode: 'CONSULT',
      seo: {},
    },
    images: [],
    featured: false,
    publishAt: null,
    unpublishAt: null,
  });

  await expect(title(page)).toHaveText('Editar servicio');
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: 'Publicado.' })).toBeVisible();
  await page.getByRole('button', { name: 'Despublicar' }).click();
  await dialog(page).getByRole('button', { name: 'Despublicar' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Publicar', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Archivar' }).click();
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByText('Registro archivado')).toBeHidden();
  await page.getByRole('button', { name: 'Archivar' }).click();
  await dialog(page).getByRole('button', { name: 'Archivar' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByText('Registro archivado: solo lectura.')).toBeVisible();
});

test('keeps unsaved changes and reports a conflict', async ({ page }) => {
  await signIn(page, '/admin/contenido/servicios');
  await fillService(page, 'Frenos e2e');
  await menu(page).getByRole('link', { name: 'Galería' }).click();
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByLabel('Nombre *')).toHaveValue('Frenos e2e');

  await page.getByRole('button', { name: 'Crear', exact: true }).click();
  await expect(title(page)).toHaveText('Editar servicio');
  await page.getByLabel('Nombre *').fill('conflicto');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'conflicto' })).toBeVisible();
  await page.getByRole('button', { name: /Recargar registro/ }).click();
  await expect(page.getByLabel('Nombre *')).toHaveValue('Frenos e2e');
});

test('loads the relation selects and requires exactly one promotion target', async ({ page }) => {
  await signIn(page, '/admin/promociones/nuevo');
  await page.getByLabel('Nombre *').fill('Campaña e2e');
  await page.getByLabel('Tipo de descuento *').selectOption('PERCENTAGE');
  await page.getByLabel('Valor *').fill('10.00');
  await page.getByLabel('Inicio *').fill('2027-01-01T10:00');
  await page.getByLabel('Finalización *').fill('2027-01-31T10:00');
  await expect(page.getByLabel('Moneda (ISO) *')).toBeHidden();
  await page.getByRole('button', { name: 'Crear', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'un destino' })).toBeVisible();
});

test('uploads an image with local validation and lists it', async ({ page }, info) => {
  // The stub keeps what was uploaded: each attempt needs its own name.
  const name = `foto_e2e_${info.repeatEachIndex}_${info.retry}.png`;
  await signIn(page, '/admin/multimedia');
  const picker = page.getByLabel(/Archivo/);

  await picker.setInputFiles({
    name: 'nota.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('no es una imagen'),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'JPG, PNG o WebP' })).toBeVisible();

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  await picker.setInputFiles({ name: name.replace('_', ' '), mimeType: 'image/png', buffer: png });
  const request = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/media'));
  await page.getByRole('button', { name: 'Subir' }).click();
  expect((await request).headers()).toMatchObject({
    'content-type': 'image/png',
    'x-file-name': name,
    'x-crt-csrf': '1',
  });
  await expect(page.getByRole('status').filter({ hasText: 'subida' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: name })).toBeVisible();
});

test('returns to login when the session expires', async ({ page }) => {
  await signIn(page, '/admin/contenido/servicios');
  await expect(title(page)).toHaveText('Servicios');
  await page.route('**/api/v1/admin/**', (route) =>
    route.fulfill({ status: 401, json: { success: false, error: { code: 'X' } } }),
  );
  await menu(page).getByRole('link', { name: 'Banners' }).click();
  await expect(title(page)).toHaveText('Acceso administrativo');
});

for (const [name, width] of [
  ['mobile', 360],
  ['desktop', 1366],
] as const) {
  test(`${name}: dashboard, list, form and media fit the screen`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await signIn(page, '/admin');
    await expect(title(page)).toHaveText('Administración');
    for (const [path, heading] of [
      ['/admin', 'Administración'],
      ['/admin/catalogo/productos', 'Productos'],
      ['/admin/contenido/banners/nuevo', 'Crear banner'],
      ['/admin/multimedia', 'Biblioteca multimedia'],
    ]) {
      await page.goto(path);
      await expect(title(page)).toHaveText(heading);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        path,
      ).toBe(true);
      await page.screenshot({
        path: info.outputPath(`${path.split('/').join('_')}.png`),
        fullPage: true,
      });
    }
  });
}
