import { JigToastHarness, JigToastHostHarness } from '@awdlab/jig-playwright';
import { expect } from '@playwright/test';

/** The app shows short messages as a toast's header, so its text is looked for in both parts. */
class ToastHarness extends JigToastHarness {
  public override async expectContent(text: string) {
    await expect(this.locator).toContainText(text);
  }
}

export class ToastHostHarness extends JigToastHostHarness {
  public override getToastByIndex(index = 0) {
    return new ToastHarness(this.getAllToasts().nth(index));
  }
}
