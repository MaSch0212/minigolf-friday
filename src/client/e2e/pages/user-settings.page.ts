import { Locator, Page } from '@playwright/test';

import { ButtonHarness, SelectHarness, SwitchHarness } from '../controls';

export class UserSettingsPage {
  public readonly title: Locator;
  public readonly language: SelectHarness;
  public readonly theme: SelectHarness;
  public readonly pushNotifications: SwitchHarness;
  public readonly notifyOnPublish: SwitchHarness;
  public readonly notifyOnStart: SwitchHarness;
  public readonly notifyOnUpdate: SwitchHarness;
  public readonly sendTestNotification: ButtonHarness;
  public readonly signOut: ButtonHarness;

  constructor(public readonly page: Page) {
    this.title = page.getByTestId('settings-title');
    this.language = new SelectHarness(page.getByTestId('settings-language'));
    this.theme = new SelectHarness(page.getByTestId('settings-theme'));
    this.pushNotifications = new SwitchHarness(page.getByTestId('settings-push'));
    this.notifyOnPublish = new SwitchHarness(page.getByTestId('settings-notify-publish'));
    this.notifyOnStart = new SwitchHarness(page.getByTestId('settings-notify-start'));
    this.notifyOnUpdate = new SwitchHarness(page.getByTestId('settings-notify-updated'));
    this.sendTestNotification = new ButtonHarness(page.getByTestId('settings-test-send'));
    this.signOut = new ButtonHarness(page.getByTestId('settings-sign-out'));
  }

  public goto() {
    return this.page.goto('/user-settings');
  }
}
