import { Locator, Page } from '@playwright/test';

import { ButtonHarness, DialogHarness, MenuHarness } from '../controls';

/** What surrounds every page: the admin menu or the player header. */
export class Shell {
  public readonly menu: MenuHarness;
  public readonly menuToggle: Locator;
  public readonly home: ButtonHarness;
  public readonly settings: ButtonHarness;
  public readonly update: ButtonHarness;
  public readonly unauthorized: Locator;
  public readonly notificationPrompt: DialogHarness;
  public readonly acceptNotifications: ButtonHarness;

  constructor(public readonly page: Page) {
    this.menu = new MenuHarness(page.getByTestId('admin-menu'));
    this.menuToggle = page.getByTestId('admin-menu-toggle');
    this.home = new ButtonHarness(page.getByTestId('nav-home'));
    this.settings = new ButtonHarness(page.getByTestId('nav-settings'));
    this.update = new ButtonHarness(page.getByTestId('update-app'));
    this.unauthorized = page.getByTestId('unauthorized');
    this.notificationPrompt = new DialogHarness(page.getByTestId('notification-prompt'));
    this.acceptNotifications = new ButtonHarness(page.getByTestId('prompt-yes'));
  }
}
