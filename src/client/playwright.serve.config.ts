import { defineConfig } from '@playwright/test';

import base from './playwright.config';

/** Runs against `ng serve` for quick local work. There is no service worker. */
export default defineConfig(base, {
  use: {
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
