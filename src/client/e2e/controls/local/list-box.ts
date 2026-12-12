import { JigListBoxHarness } from '@awdlab/jig-playwright';

/** `jig-list-box`, or a popover around one. */
export class ListBoxHarness extends JigListBoxHarness {
  public clickItemByText(text: string) {
    return this.item.filter({ hasText: text }).click();
  }
}
