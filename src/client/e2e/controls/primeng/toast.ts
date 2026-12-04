import { Locator, Page, expect } from '@playwright/test';

import { PngHarness } from './harness';

/** A message of `p-toast`. */
export class PngToastHarness extends PngHarness {
  public expectContent(text: string) {
    return expect(this.locator).toContainText(text);
  }
}

export class PngToastHostHarness extends PngHarness {
  constructor(page: Page) {
    super(page.getByTestId('toasts'));
  }

  public getAllToasts(): Locator {
    return this.locator.locator('.p-toast-message');
  }
  public getToastByIndex(index = 0) {
    return new PngToastHarness(this.getAllToasts().nth(index));
  }
  public expectToastCount(count: number) {
    return expect(this.getAllToasts()).toHaveCount(count);
  }
}
