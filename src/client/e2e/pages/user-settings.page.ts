import { Page } from '@playwright/test';

import { ButtonHarness } from '../controls';

export class UserSettingsPage {
  public readonly signOut: ButtonHarness;

  constructor(public readonly page: Page) {
    this.signOut = new ButtonHarness(page.getByTestId('settings-sign-out'));
  }

  public goto() {
    return this.page.goto('/user-settings');
  }
}
