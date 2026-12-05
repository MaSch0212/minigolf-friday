import { JigHarness } from '@awdlab/jig-playwright';
import { Locator } from '@playwright/test';

/** The admin navigation: a `jig-menu` behind a button on phones, links in a bar above that. */
export class MenuHarness extends JigHarness {
  public getItemByLabel(label: string): Locator {
    return this.locator
      .getByRole('link', { name: label })
      .or(this.page.getByRole('menuitem', { name: label }));
  }
}
