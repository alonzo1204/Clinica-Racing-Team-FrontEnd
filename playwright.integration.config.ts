import { defineConfig, devices } from '@playwright/test';

/**
 * Real backend checks through the dev proxy (backend on 127.0.0.1:3000, started by you).
 * Credentials come from the environment; without them the tests are skipped.
 */
export default defineConfig({
  testDir: './e2e/integration',
  workers: 1,
  reporter: 'list',
  // No traces or videos: they would capture passwords and tokens.
  use: { baseURL: 'http://localhost:4200', trace: 'off', video: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: true },
});
