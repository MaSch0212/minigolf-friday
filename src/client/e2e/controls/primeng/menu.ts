import { Locator } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-menubar`. */
export class PngMenuHarness extends PngHarness {
  public getItemByLabel(label: string): Locator {
    return this.locator.locator('.p-menuitem-link').filter({ hasText: label });
  }
}
