import { Locator, expect } from '@playwright/test';

import { animationsDone } from './animations';
import { PngHarness } from './harness';

/** `p-accordion`. */
export class PngAccordionHarness extends PngHarness {
  public readonly panels: Locator;

  constructor(locator: Locator) {
    super(locator);
    this.panels = locator.locator('.p-accordion-tab');
  }

  public getPanelByIndex(index: number) {
    return new PngAccordionPanelHarness(this.panels.nth(index));
  }
  public expectPanelCount(count: number) {
    return expect(this.panels).toHaveCount(count);
  }
}

export class PngAccordionPanelHarness extends PngHarness {
  public readonly header: Locator;
  public readonly content: Locator;

  constructor(locator: Locator) {
    super(locator);
    this.header = locator.locator('.p-accordion-header');
    this.content = locator.locator('.p-accordion-content');
  }

  public expectHeaderText(expected: string) {
    return expect(this.header).toContainText(expected);
  }
  public async toggle() {
    await this.header.locator('.p-accordion-header-link').click();
    await animationsDone(this.page);
  }
}
