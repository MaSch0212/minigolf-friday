import { PngDialogHarness } from './dialog';

/** `p-confirmDialog`. jig has no separate control: use its dialog and footer buttons. */
export class PngConfirmDialogHarness extends PngDialogHarness {
  public accept() {
    return this.locator.locator('.p-confirm-dialog-accept').click();
  }
}
