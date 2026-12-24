import { defineConfig, devices } from '@playwright/test';

const port = 4000;
const ci = !!process.env['CI'];

/**
 * Production SSR build behind a stub API on the same origin (simulated responses).
 * Run `npm run build` first.
 */
export default defineConfig({
  testDir: './e2e',
  // Real backend checks have their own config and need credentials.
  testIgnore: 'integration/**',
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // `github` turns failures into annotations, readable without downloading the report.
  reporter: ci ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node e2e/support/gateway.mjs',
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    env: { PORT: String(port) },
  },
});
