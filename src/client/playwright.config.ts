import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import type { TestOptions } from './e2e/fixtures/test';

if (!existsSync(join(__dirname, 'src/app/api/stubs.ts'))) {
  throw new Error('The API stubs are missing. Run `pnpm install` to generate them from the API.');
}

/**
 * Runs against the production build, which has the service worker, like users get it.
 * The app is mostly used on phones, so every spec runs as an Android and as an iPhone.
 */
export default defineConfig<TestOptions>({
  testDir: './e2e/specs',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4310',
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
    expectServiceWorker: true,
  },
  projects: [
    {
      name: 'android',
      // The full Chromium: the headless shell always denies notification permission.
      use: { ...devices['Pixel 7'], channel: 'chromium' },
    },
    // WebKit's service worker would send requests past the network stubs.
    { name: 'iphone', use: { ...devices['iPhone 15'], serviceWorkers: 'block' } },
  ],
  webServer: {
    command: 'pnpm exec ng build && node e2e/server/static-server.mjs 4310',
    url: 'http://localhost:4310',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
