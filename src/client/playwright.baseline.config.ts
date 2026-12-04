import { defineConfig, devices } from '@playwright/test';

import base from './playwright.config';

import type { TestOptions } from './e2e/fixtures/test';

const desktop = { viewport: { width: 1280, height: 900 } };
const mobile = { ...devices['Pixel 7'], channel: 'chromium' };

/**
 * Takes screenshots of every control in use, to compare looks and layout across UI changes.
 * Writes to `docs/superpowers/ui-baseline`, or to `BASELINE_DIR` if set.
 */
export default defineConfig<TestOptions>({
  ...base,
  testDir: './e2e/baseline',
  retries: 0,
  reporter: [['list']],
  projects: [
    { name: 'desktop-light', use: { ...desktop, colorScheme: 'light' } },
    { name: 'desktop-dark', use: { ...desktop, colorScheme: 'dark' } },
    { name: 'mobile-light', use: { ...mobile, colorScheme: 'light' } },
    { name: 'mobile-dark', use: { ...mobile, colorScheme: 'dark' } },
  ],
});
