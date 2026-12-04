import { Page, expect } from '@playwright/test';

/**
 * Resolves once no Angular animation is running. PrimeNG overlays ignore or lose clicks while
 * they are still animating.
 */
export function animationsDone(page: Page) {
  return expect(page.locator('.ng-animating')).toHaveCount(0);
}
