import { defineConfig, devices } from '@playwright/test';

const port = 4000;
const ci = !!process.env['CI'];

/** Runs against the production SSR server: `npm run build` first. */
export default defineConfig({
  testDir: './e2e',
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run serve:ssr',
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    env: { PORT: String(port), NG_ALLOWED_HOSTS: 'localhost' },
  },
});
