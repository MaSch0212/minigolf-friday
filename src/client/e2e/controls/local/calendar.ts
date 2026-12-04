import { JigCalendarHarness, JigMaskInputHarness } from '@awdlab/jig-playwright';
import { expect } from '@playwright/test';

import { focusInput } from './focus-input';

/** `jig-calendar` with an input. Values are typed, where jig's harness picks days. */
export class CalendarHarness extends JigCalendarHarness {
  private readonly _mask = new JigMaskInputHarness(this.locator);

  /** Types a value as shown, e.g. `06/28/2030 19:45`; the input adds the separators itself. */
  public async fill(value: string) {
    // Not a click: an already open overlay (dialog autofocus) can cover the input.
    await focusInput(this._mask.proxy);
    await this._mask.press('Home');
    await this._mask.pressSequentially(value.replace(/\D/g, ''));
    // Leaving the input closes the overlay; Escape would revert or close a surrounding dialog.
    await this._mask.proxy.blur();
    await expect(this.days).toBeHidden();
  }
  public expectValue(value: string) {
    const parts = ['section', 'section-placeholder', 'separator']
      .map(x => this._mask.classes[x as 'section'])
      .join(', ');
    return expect
      .poll(async () =>
        (await this.locator.locator(parts).allTextContents()).join('').replace(/\s+/g, ' ')
      )
      .toBe(value);
  }
}
