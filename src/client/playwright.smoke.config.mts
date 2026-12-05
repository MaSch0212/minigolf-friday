import { defineConfig, devices } from '@playwright/test';

import { SMOKE_URL } from './e2e/smoke/address.ts';

/**
 * Drives the real Docker image, server and database included; nothing is stubbed.
 * Needs a built image: `pnpm build` in the repository root.
 */
export default defineConfig({
  testDir: './e2e/smoke',
  outputDir: 'test-results-smoke',
  globalSetup: './e2e/smoke/container.ts',
  forbidOnly: !!process.env['CI'],
  // The test fills a database: a second attempt would find what the first one left behind.
  retries: 0,
  workers: 1,
  // Most of it is waiting for the registration deadline, which is up to 150 s away.
  timeout: 6 * 60_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-smoke' }]],
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium',
    baseURL: SMOKE_URL,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
    actionTimeout: 20_000,
  },
});
