import { expect } from '@playwright/test';

import { PngHarness } from './harness';

/** `input[pInputText]` or `textarea[pInputTextarea]`, or a wrapper around one. */
export class PngInputHarness extends PngHarness {
  public fill(value: string) {
    return this.native('input, textarea').fill(value);
  }
  public clear() {
    return this.native('input, textarea').clear();
  }
  public expectValue(value: string | RegExp) {
    return expect(this.native('input, textarea')).toHaveValue(value);
  }
  public override press(key: string) {
    return this.native('input, textarea').press(key);
  }
}
