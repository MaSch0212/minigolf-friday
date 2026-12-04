import { Locator, expect } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-listbox`. */
export class PngListBoxHarness extends PngHarness {
  public readonly item: Locator;

  constructor(locator: Locator) {
    super(locator);
    this.item = locator.locator('li.p-listbox-item');
  }

  public expectItemsCount(count: number) {
    return expect(this.item).toHaveCount(count);
  }
  public clickItemByText(text: string) {
    return this.item.filter({ hasText: text }).click();
  }
}
