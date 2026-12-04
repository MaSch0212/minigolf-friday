import { Locator } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-inputIcon`: the host has no size of its own, the glyph inside is what gets clicked. */
export class PngIconHarness extends PngHarness {
  public override click(options?: Parameters<Locator['click']>[0]) {
    return this.locator.locator('span').click(options);
  }
}
