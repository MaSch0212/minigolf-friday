import { Locator, expect } from '@playwright/test';

/**
 * Focuses an input that may sit in a dialog that is still opening: focusing it too early does
 * nothing, and the keys typed next would go elsewhere.
 */
export async function focusInput(input: Locator) {
  await expect(input).toBeVisible();
  await input.focus();
  await expect(input).toBeFocused();
}
