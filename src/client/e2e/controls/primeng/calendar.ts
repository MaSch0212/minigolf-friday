import { expect } from '@playwright/test';

import { PngHarness } from './harness';

/**
 * `p-calendar`, used for dates, times and both. Values are typed into its input, where jig's
 * calendar harness picks days from the overlay.
 */
export class PngCalendarHarness extends PngHarness {
  public async fill(value: string) {
    const input = this.locator.locator('input');
    // Not a click: an already open overlay (dialog autofocus) can cover the input.
    await input.focus();
    // p-calendar only reads typed input, not input set programmatically.
    await input.pressSequentially(value);
    // Enter closes the overlay and keeps the focus. Escape would close a surrounding dialog as
    // well, and Tab would focus the next field, which may open its own overlay.
    await input.press('Enter');
    await expect(this.page.locator('.p-datepicker')).toBeHidden();
  }
  public expectValue(value: string | RegExp) {
    return expect(this.locator.locator('input')).toHaveValue(value);
  }
}
