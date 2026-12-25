import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

/**
 * Automated accessibility (axe, WCAG A/AA rules) and overflow sweep over the routes of the app,
 * with simulated responses. Passing it is not a WCAG conformance claim: see docs/audit.
 */
const PUBLIC = [
  '/',
  '/nosotros',
  '/servicios',
  '/servicios/servicio-de-prueba',
  '/proyectos',
  '/proyectos/proyecto-de-prueba',
  '/galeria',
  '/contacto',
  '/productos',
  '/productos/producto-de-prueba',
  '/motocicletas',
  '/motocicletas/moto-de-prueba',
  '/promociones',
  '/buscar?q=moto',
  '/sorteos',
  '/sorteos/sorteo-de-prueba',
  '/sorteos/sorteo-finalizado',
  '/sorteos/sorteo-de-prueba/comprar',
  '/seguimiento',
  '/no-existe',
  '/account/login',
  '/account/registro',
  '/account/recuperar',
  '/admin/login',
];
const ACCOUNT = [
  '/account',
  '/account/compras',
  '/account/tickets',
  '/account/reclamar',
  '/account/verificacion',
  '/account/seguridad',
];
const RAFFLE = '/admin/raffles/00000000-0000-4000-8000-000000000601';
const ADMIN = [
  '/admin',
  '/admin/multimedia',
  '/admin/configuracion',
  '/admin/contenido/cms',
  '/admin/contenido/banners',
  '/admin/contenido/servicios',
  '/admin/contenido/galeria',
  '/admin/contenido/servicios/nuevo',
  '/admin/catalogo/productos',
  '/admin/catalogo/productos/nuevo',
  '/admin/motocicletas/unidades',
  '/admin/promociones',
  '/admin/promociones/nuevo',
  '/admin/raffles',
  '/admin/raffles/nuevo',
  RAFFLE,
  `${RAFFLE}/premios`,
  `${RAFFLE}/bases`,
  `${RAFFLE}/estado`,
  `${RAFFLE}/participacion`,
  '/admin/finanzas',
  '/admin/finanzas/pagos',
  '/admin/finanzas/pagos/00000000-0000-4000-8000-000000000701',
  '/admin/finanzas/movimientos',
  '/admin/finanzas/excepciones',
  '/admin/finanzas/conciliacion',
  '/admin/finanzas/metodos',
  '/admin/automation',
  '/admin/automation/monitoreo',
  '/admin/notificaciones',
  '/admin/analytics',
];

async function settle(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/** The server sends a Content-Security-Policy: no page may trip over it. */
function watchPolicy(page: Page, blocked: string[]) {
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) {
      blocked.push(`${page.url()} ${message.text()}`);
    }
  });
}

async function audit(page: Page, path: string) {
  await page.goto(path);
  await settle(page);
  // A sweep over an error state would prove nothing.
  await expect.soft(page.getByText('No pudimos cargar el contenido'), path).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const found = violations.map(
    (v) => `${v.id}: ${v.nodes.map((node) => node.target.join(' ')).join(' | ')}`,
  );
  expect.soft(found, `${path} accessibility`).toEqual([]);
  // WCAG 1.4.10 reflow: at 320 CSS px (400% zoom) content must not scroll sideways.
  await page.setViewportSize({ width: 320, height: 780 });
  // Polled: the layout may still be settling right after the resize.
  await expect
    .soft(async () => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} overflow at 320px`).toBeLessThanOrEqual(0);
    })
    .toPass({ timeout: 2000 });
  await page.setViewportSize({ width: 1280, height: 720 });
}

async function signIn(page: Page, path: string, email: string) {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).not.toHaveURL(/login/);
}

test.use({ reducedMotion: 'reduce' });
test.describe.configure({ timeout: 240_000 });

const blocked: string[] = [];
test.beforeEach(({ page }) => {
  blocked.length = 0;
  watchPolicy(page, blocked);
});
test.afterEach(() => expect(blocked).toEqual([]));

test('public pages have no detectable violations', async ({ page }) => {
  for (const path of PUBLIC) await audit(page, path);
});

test('customer account has no detectable violations', async ({ page }) => {
  await signIn(page, '/account/login', 'customer@example.test');
  for (const path of ACCOUNT) await audit(page, path);
});

test('administration has no detectable violations', async ({ page }) => {
  await signIn(page, '/admin/login', 'full@example.test');
  for (const path of ADMIN) await audit(page, path);
});
