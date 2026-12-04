import { Locator } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-button` or `button[pButton]`. */
export class PngButtonHarness extends PngHarness {
  public override click(options?: Parameters<Locator['click']>[0]) {
    return this.native('button').click(options);
  }
}
