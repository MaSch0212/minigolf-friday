import { defineConfig } from '@playwright/test';

import base from './playwright.config';

import type { TestOptions } from './e2e/fixtures/test';

/**
 * Runs against `ng serve` for quick local work. There is no service worker.
 *
 * The base config is spread rather than passed to `defineConfig` as a second argument, which
 * would start its web server in addition to this one.
 */
export default defineConfig<TestOptions>({
  ...base,
  use: {
    ...base.use,
    baseURL: 'http://localhost:4311',
    expectServiceWorker: false,
  },
  webServer: {
    command: 'pnpm exec ng serve --port 4311',
    url: 'http://localhost:4311',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
