import { Locator, Page, expect } from '@playwright/test';

const STATE_SELECTORS = {
  disabled: ':disabled, [disabled], [aria-disabled]:not([aria-disabled="false"]), .p-disabled',
  readonly: '[readonly], [aria-readonly]:not([aria-readonly="false"])',
  invalid: '[aria-invalid]:not([aria-invalid="false"]), .ng-invalid',
  required: '[required], [aria-required]:not([aria-required="false"])',
} as const;

/** PrimeNG counterpart of `JigHarness` from `@awdlab/jig-playwright`, with the same API. */
export class PngHarness {
  constructor(public readonly locator: Locator) {}

  public get page(): Page {
    return this.locator.page();
  }

  public click(options?: Parameters<Locator['click']>[0]) {
    return this.locator.click(options);
  }
  public hover(options?: Parameters<Locator['hover']>[0]) {
    return this.locator.hover(options);
  }
  public focus() {
    return this.locator.focus();
  }
  public blur() {
    return this.locator.blur();
  }
  public press(key: string, options?: Parameters<Locator['press']>[1]) {
    return this.locator.press(key, options);
  }

  public expectVisible(visible = true) {
    return expect(this.locator).toBeVisible({ visible });
  }
  public expectAttached(attached = true) {
    return expect(this.locator).toBeAttached({ attached });
  }
  public expectText(text: string | RegExp) {
    return expect(this.locator).toHaveText(text, { useInnerText: true });
  }
  public expectDisabled(disabled = true) {
    return this.expectState('disabled', disabled);
  }
  public expectReadonly(readonly = true) {
    return this.expectState('readonly', readonly);
  }
  public expectInvalid(invalid = true) {
    return this.expectState('invalid', invalid);
  }
  public expectRequired(required = true) {
    return this.expectState('required', required);
  }
  public expectState(state: keyof typeof STATE_SELECTORS, present = true) {
    const selector = STATE_SELECTORS[state];
    return expect(async () => {
      const matches = await this.locator.evaluate(
        (el, sel) => el.matches(sel) || !!el.querySelector(sel),
        selector
      );
      expect(matches).toBe(present);
    }).toPass();
  }

  /** The element of the given kind: the host itself or the one inside it. */
  protected native(selector: string): Locator {
    return this.locator.locator(selector).or(this.locator.and(this.page.locator(selector)));
  }
}
