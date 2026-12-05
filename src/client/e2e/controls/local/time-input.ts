import { JigMaskInputHarness } from '@awdlab/jig-playwright';

import { focusInput } from './focus-input';

/** `jig-mask-input` for an `HH:mm` time. */
export class TimeInputHarness extends JigMaskInputHarness {
  public async fill(value: string) {
    await focusInput(this.proxy);
    await this.press('Home');
    await this.pressSequentially(value.replace(':', ''));
  }
}
