import { JigDialogHarness } from '@awdlab/jig-playwright';

/** The app's confirm dialog: jig has no separate control for it. */
export class ConfirmDialogHarness extends JigDialogHarness {
  public accept() {
    return this.locator.getByTestId('confirm-accept').click();
  }
}
