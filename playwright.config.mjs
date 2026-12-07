import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT || 43817);

export default defineConfig({
  testDir: './tests/e2e',
  testIgnore: ['**/firebase-account-session.spec.mjs'],
  fullyParallel: true,
  workers: 2,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-iphone-webkit', use: { ...devices['iPhone 16'] } }
  ],
  webServer: {
    command: 'node tests/e2e/server.mjs',
    url: `http://127.0.0.1:${port}`,
    env: { PORT: String(port) },
    // Never silently run BrewLab E2E against an unrelated server on this port.
    reuseExistingServer: false,
    timeout: 30_000
  }
});
