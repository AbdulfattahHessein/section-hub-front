import { defineConfig, devices } from '@playwright/test';

/**
 * SectionHub E2E configuration.
 *
 * The suite runs against whatever BASE_URL points at (the live site by default) using the demo
 * accounts. Every role signs in once in the `setup` project and the session is reused from
 * `.auth/<role>.json`, because the API allows five logins per minute per IP and a per-test login
 * would throttle the whole run.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://section-hub.runasp.net',
    locale: 'ar-EG',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
});
