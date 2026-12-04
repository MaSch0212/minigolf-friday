import { Locator, expect } from '@playwright/test';

import { animationsDone } from './animations';
import { PngHarness } from './harness';

/** `p-dropdown`. Its panel may be appended to the body, and only one is open at a time. */
export class PngSelectHarness extends PngHarness {
  private get panel(): Locator {
    return this.page.locator('.p-dropdown-panel');
  }

  public async open() {
    await this.locator.locator('.p-dropdown').click();
    await expect(this.panel).toBeVisible();
    await animationsDone(this.page);
  }
  public async close() {
    await this.page.keyboard.press('Escape');
    await expect(this.panel).toBeHidden();
  }
  public async clickItemByText(text: string) {
    await this.panel.locator('li.p-dropdown-item').filter({ hasText: text }).click();
    await expect(this.panel).toBeHidden();
  }
  public expectSelectedItemText(text: string) {
    return expect(this.locator.locator('.p-dropdown-label')).toContainText(text);
  }
}
