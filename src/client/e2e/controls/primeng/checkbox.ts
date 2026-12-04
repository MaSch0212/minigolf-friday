import { expect } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-checkbox`. */
export class PngCheckboxHarness extends PngHarness {
  public toggle() {
    return this.locator.locator('.p-checkbox').click();
  }
  public expectValue(value: boolean) {
    return expect(this.locator.locator('input[type="checkbox"]')).toBeChecked({ checked: value });
  }
}
