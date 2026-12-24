import { expect, test } from '@playwright/test';

/** Production build: preferences, responsiveness and exclusion of internal pages. */
test('the design system showcase does not exist in production', async ({ page }) => {
  const response = await page.goto('/dev/design-system');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada');
});

test('sound starts off, needs a click and the choices survive a reload', async ({ page }) => {
  const sounds: string[] = [];
  page.on('console', (message) => message.type() === 'error' && sounds.push(message.text()));
  await page.goto('/');
  const sound = page.getByRole('button', { name: 'Sonido' });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');

  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Experiencia' }).click();
  await page.getByRole('radio', { name: /Street Mode/ }).check();
  await page.reload();

  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'light');
  expect(sounds).toEqual([]);
});

test('system reduced motion wins', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  await expect(page.locator('html')).toHaveAttribute('data-motion', 'none');
});

test('self-hosted fonts load and nothing is requested from other hosts', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => !r.url().startsWith('http://localhost') && external.push(r.url()));
  await page.goto('/');

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  });
  expect(loaded.join()).toContain('Inter');
  expect(loaded.join()).toContain('Barlow Condensed');
  expect(external).toEqual([]);
});

for (const [name, width, height] of [
  ['mobile', 360, 740],
  ['tablet', 768, 1024],
  ['desktop', 1366, 800],
] as const) {
  test(`${name}: no horizontal overflow on public, login and admin screens`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

    for (const path of ['/', '/account/login', '/admin/login']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await fits(), path).toBe(true);
    }

    await page.getByLabel('Correo electrónico').fill('user@example.test');
    await page.getByRole('textbox', { name: 'Contraseña' }).fill('stub-only-password');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Administración');
    expect(await fits()).toBe(true);
    await expect(page.getByRole('button', { name: 'Sonido' })).toHaveCount(0);

    const nav = page.getByRole('link', { name: 'Inicio del panel' });
    if (width < 768) await page.getByRole('button', { name: 'Menú' }).click();
    await expect(nav).toBeVisible();
  });
}
