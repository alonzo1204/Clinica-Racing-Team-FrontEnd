import { expect, Page, test } from '@playwright/test';

/** Public website against the stub CMS (simulated responses, fictitious content). */
const failWith = (page: Page, path: string, status: number, data: unknown = null) =>
  page.route(`**/api/v1/public/${path}*`, (route) =>
    route.fulfill({ status, json: { success: status < 300, data, meta: {} } }),
  );

const openPage = async (page: Page, name: string) => {
  const nav = page.getByRole('navigation', { name: 'Principal' });
  const link = nav.getByRole('link', { name });
  await expect(nav.or(page.getByRole('button', { name: 'Menú' })).first()).toBeVisible();
  if (!(await link.isVisible())) await nav.getByRole('button', { name: 'Más' }).click();
  await link.click();
};

for (const [path, heading] of [
  ['/nosotros', 'Quiénes somos (prueba)'],
  ['/servicios', 'Servicios'],
  ['/servicios/servicio-de-prueba', 'Servicio de prueba'],
  ['/proyectos', 'Proyectos'],
  ['/proyectos/proyecto-de-prueba', 'Proyecto de prueba'],
  ['/galeria', 'Galería'],
  ['/contacto', 'Contacto'],
  ['/productos', 'Productos y repuestos'],
  ['/productos/producto-de-prueba', 'Producto de prueba'],
]) {
  test(`${path} is server rendered with status 200 and its own head`, async ({ request }) => {
    const response = await request.get(path);
    const html = await response.text();

    expect(response.status()).toBe(200);
    expect(html).toContain(heading);
    expect(html).toContain(`<link rel="canonical" href="https://crt.example.test${path}">`);
    expect(html).toContain('property="og:title"');
    expect(html).not.toContain('noindex');
  });
}

test('the home head carries structured data from published settings', async ({ request }) => {
  const html = await (await request.get('/')).text();

  expect(html).toContain('application/ld+json');
  expect(html).toContain('"@type":"AutomotiveBusiness"');
  expect(html).toContain('name="twitter:card"');
});

for (const path of ['/servicios/no-existe', '/proyectos/no-existe', '/productos/no-existe']) {
  test(`${path} answers 404 and is not indexable`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
}

test('robots and sitemap use the configured domain', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'Sitemap: https://crt.example.test/sitemap.xml',
  );
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('https://crt.example.test/servicios/servicio-de-prueba');
  expect(sitemap).toContain('https://crt.example.test/proyectos/proyecto-de-prueba');
  expect(sitemap).toContain('https://crt.example.test/productos/producto-de-prueba');
  expect(sitemap).not.toContain('/account');
});

test('desktop navigation marks the current page', async ({ page }) => {
  await page.goto('/');
  await openPage(page, 'Servicios');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Servicios');
  await expect(page).toHaveTitle('Servicios · CRT');
  await expect(
    page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Servicios' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('mobile menu opens, closes with Escape and after navigating', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Menú' });
  const nav = page.getByRole('navigation', { name: 'Principal' });
  await expect(nav).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await openPage(page, 'Contacto');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contacto');
  await expect(nav).toBeHidden();
});

test('WhatsApp links use the published number and name the service', async ({ page }) => {
  await page.goto('/servicios');

  const link = page.getByRole('link', { name: /Consultar sobre Servicio de prueba/ });
  await expect(link).toHaveAttribute(
    'href',
    `https://wa.me/51900000000?text=${encodeURIComponent('Hola, quiero consultar sobre: Servicio de prueba')}`,
  );
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

test('gallery viewer works with the keyboard and returns focus', async ({ page }) => {
  await page.goto('/galeria');
  await page.waitForLoadState('networkidle');
  const first = page.getByRole('button', { name: 'Portada' });

  await first.focus();
  await page.keyboard.press('Enter');
  const viewer = page.getByRole('dialog', { name: 'Visor de imágenes' });
  await expect(viewer).toContainText('(1 de 2)');
  await page.keyboard.press('ArrowRight');
  await expect(viewer).toContainText('(2 de 2)');
  await viewer.getByRole('button', { name: 'Ampliar' }).click();
  await expect(viewer.getByRole('button', { name: 'Ampliar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Escape');

  await expect(viewer).toBeHidden();
  await expect(first).toBeFocused();
});

test('a missing image file leaves a placeholder', async ({ page }) => {
  await page.route('**/api/v1/public/media/**', (route) => route.fulfill({ status: 404 }));
  await page.goto('/servicios');

  await expect(page.getByRole('img', { name: 'Foto del servicio' })).toHaveClass('placeholder');
});

test('an API failure shows a retry that recovers', async ({ page }) => {
  await page.goto('/contacto');
  await page.waitForLoadState('networkidle');
  await failWith(page, 'services', 500);
  await openPage(page, 'Servicios');

  await expect(page.getByRole('alert')).toContainText('no está disponible');
  await page.unroute('**/api/v1/public/services*');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('link', { name: 'Servicio de prueba', exact: true })).toBeVisible();
});

test('an empty catalogue explains itself', async ({ page }) => {
  await page.goto('/contacto');
  await page.waitForLoadState('networkidle');
  await failWith(page, 'services', 200, { page: 1, pageSize: 100, items: [] });
  await openPage(page, 'Servicios');

  await expect(
    page.getByRole('heading', { name: 'Aún no hay servicios publicados' }),
  ).toBeVisible();
});

test('public pages in Street Mode with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Experiencia' }).click();
  await page.getByRole('radio', { name: /Street Mode/ }).check();

  await expect(page.locator('html')).toHaveAttribute('data-motion', 'none');
  await expect(page.getByRole('link', { name: 'Ver servicios' })).toBeVisible();
});

for (const [name, width, height] of [
  ['mobile', 360, 740],
  ['tablet', 768, 1024],
  ['desktop', 1366, 800],
] as const) {
  test(`${name}: public pages have no horizontal overflow`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });

    for (const path of [
      '/',
      '/nosotros',
      '/productos',
      '/productos/producto-de-prueba',
      '/motocicletas',
      '/motocicletas/moto-de-prueba',
      '/servicios',
      '/proyectos',
      '/galeria',
      '/contacto',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        path,
      ).toBe(true);
    }
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Clipped content does not scroll, so the hero is measured on its own.
    for (const part of [
      page.getByRole('heading', { level: 1 }),
      page.locator('app-hero-carousel .is-active .actions'),
    ]) {
      const box = (await part.boundingBox()) ?? { x: -1, width: 0 };
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    // The ignition sequence has to finish before the picture means anything.
    // The flyers keep moving, so only the logo is waited for.
    await page.waitForFunction(
      () =>
        document
          .querySelector('app-animated-logo')
          ?.getAnimations({ subtree: true })
          .every((a) => a.playState !== 'running') ?? false,
    );
    await page.screenshot({ path: info.outputPath(`home-${name}.png`), fullPage: true });
  });
}

for (const [path, selector] of [
  ['/', 'app-service-card'],
  ['/servicios', 'app-service-card'],
  ['/nosotros', 'app-section-block'],
  ['/servicios/servicio-de-prueba', 'article'],
  ['/productos/producto-de-prueba', '.detail'],
  ['/motocicletas/moto-de-prueba', '.detail'],
]) {
  test(`${path} hydrates without redrawing the server rendered content`, async ({ page }) => {
    await page.addInitScript((target) => {
      const state = window as unknown as { removed: number };
      state.removed = 0;
      new MutationObserver((records) => {
        for (const node of records.flatMap((record) => [...record.removedNodes])) {
          if (node instanceof Element && (node.matches(target) || node.querySelector(target))) {
            state.removed++;
          }
        }
      }).observe(document, { childList: true, subtree: true });
    }, selector);
    await page.goto(path);
    await page.waitForLoadState('networkidle');

    await expect(page.locator(selector)).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => (window as unknown as { removed: number }).removed)).toBe(0);
  });
}
