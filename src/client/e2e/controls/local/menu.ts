import { JigHarness } from '@awdlab/jig-playwright';
import { Locator } from '@playwright/test';

/** The admin navigation: links in a bar on wide screens, a `jig-menu` behind a button below. */
export class MenuHarness extends JigHarness {
  public getItemByLabel(label: string): Locator {
    return this.locator
      .getByRole('link', { name: label })
      .or(this.page.getByRole('menuitem', { name: label }));
  }
}
