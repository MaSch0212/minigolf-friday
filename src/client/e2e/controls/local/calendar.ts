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
  /** Removes the last part of a typed value, which leaves the input incomplete. */
  public async removeLastPart() {
    await focusInput(this._mask.proxy);
    await this._mask.press('End');
    await this._mask.press('Backspace');
    await this._mask.proxy.blur();
    await expect(this.days).toBeHidden();
  }
  /** Opens the calendar and picks a day of the month it shows. */
  public async pickDay(day: number) {
    await this._mask.locator.click();
    await this.selectDay(day);
    await expect(this.daySelected).toHaveText(String(day));
    // Only a click outside closes the overlay; the corner of the page is beside any dialog.
    await this.locator.page().mouse.click(5, 5);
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
