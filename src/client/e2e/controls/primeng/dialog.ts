import { Locator, expect } from '@playwright/test';

import { PngHarness } from './harness';

/** `p-dialog`; the host stays in place while the dialog is closed. */
export class PngDialogHarness extends PngHarness {
  public readonly title: Locator;
  public readonly content: Locator;
  public readonly footerButtons: Locator;
  private readonly _panel: Locator;

  constructor(locator: Locator) {
    super(locator);
    this._panel = locator.locator('.p-dialog');
    this.title = this._panel.locator('.p-dialog-header');
    this.content = this._panel.locator('.p-dialog-content');
    this.footerButtons = this._panel.locator('.p-dialog-footer button');
  }

  public expectOpened(opened = true) {
    return expect(this._panel).toBeVisible({ visible: opened });
  }
  public close() {
    return this._panel.locator('.p-dialog-header-close').click();
  }
}
