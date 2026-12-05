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
  /**
   * Picks a day of the shown month the way a touch screen does: a button next to the input opens
   * the calendar in a dialog. Only for fields without a time, whose dialog the pick closes.
   */
  public async pickDay(day: number) {
    const testId = await this.locator.getAttribute('data-testid');
    await this.page.getByTestId(`${testId}-picker`).tap();
    // The calendar in the dialog is the one without a test id.
    const picker = new JigCalendarHarness(
      this.page.getByRole('dialog').locator('jig-calendar:not([data-testid])')
    );
    await picker.selectDay(day);
    await expect(picker.locator).toBeHidden();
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
