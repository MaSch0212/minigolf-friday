import { expect } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-inputSwitch`. */
export class PngSwitchHarness extends PngHarness {
  public toggle() {
    return this.locator.locator('.p-inputswitch').click();
  }
  public expectValue(value: boolean) {
    return expect(this.locator.locator('input')).toBeChecked({ checked: value });
  }
  public override expectDisabled(disabled = true) {
    return expect(this.locator.locator('input')).toBeEnabled({ enabled: !disabled });
  }
}
