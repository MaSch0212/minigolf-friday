import { Locator, Page } from '@playwright/test';

import {
  ButtonHarness,
  CheckboxHarness,
  ConfirmDialogHarness,
  DialogHarness,
  IconHarness,
  InputHarness,
  ListBoxHarness,
} from '../controls';

class UserDialog extends DialogHarness {
  public readonly alias = new InputHarness(this.page.getByTestId('user-alias'));
  public readonly isPlayer = new CheckboxHarness(this.page.getByTestId('user-role-player'));
  public readonly isAdmin = new CheckboxHarness(this.page.getByTestId('user-role-admin'));
  public readonly addAvoid = new ButtonHarness(this.page.getByTestId('user-avoid-add'));
  public readonly addPrefer = new ButtonHarness(this.page.getByTestId('user-prefer-add'));
  public readonly avoidOptions = new ListBoxHarness(this.page.getByTestId('user-avoid-options'));
  public readonly preferOptions = new ListBoxHarness(this.page.getByTestId('user-prefer-options'));
  public readonly avoided: Locator = this.page.getByTestId('user-avoid-row');
  public readonly preferred: Locator = this.page.getByTestId('user-prefer-row');
  public readonly loginToken = new InputHarness(this.page.getByTestId('user-token'));
  public readonly showLoginToken = new IconHarness(this.page.getByTestId('user-token-show'));
  public readonly openWelcome = new ButtonHarness(this.page.getByTestId('user-welcome-open'));
  public readonly save = new ButtonHarness(this.page.getByTestId('user-save'));

  public removeAvoided(alias: string) {
    return new ButtonHarness(
      this.avoided.filter({ hasText: alias }).getByTestId('user-avoid-remove')
    ).click();
  }
}

class WelcomeDialog extends DialogHarness {
  public readonly done = new ButtonHarness(this.page.getByTestId('welcome-done'));
}

class PushDialog extends DialogHarness {
  public readonly subject = new InputHarness(this.page.getByTestId('push-title'));
  public readonly message = new InputHarness(this.page.getByTestId('push-body'));
  public readonly send = new ButtonHarness(this.page.getByTestId('push-send'));
}

export class UsersPage {
  public readonly filter: InputHarness;
  public readonly add: ButtonHarness;
  public readonly rows: Locator;
  public readonly adminCount: Locator;
  public readonly playerCount: Locator;
  public readonly dialog: UserDialog;
  public readonly welcome: WelcomeDialog;
  public readonly push: PushDialog;
  public readonly confirm: ConfirmDialogHarness;

  constructor(public readonly page: Page) {
    this.filter = new InputHarness(page.getByTestId('users-filter'));
    this.add = new ButtonHarness(page.getByTestId('users-add'));
    this.rows = page.getByTestId('user-row');
    this.adminCount = page.getByTestId('users-admin-count');
    this.playerCount = page.getByTestId('users-player-count');
    this.dialog = new UserDialog(page.getByTestId('user-dialog'));
    this.welcome = new WelcomeDialog(page.getByTestId('welcome-dialog'));
    this.push = new PushDialog(page.getByTestId('push-dialog'));
    this.confirm = new ConfirmDialogHarness(page.getByTestId('confirm-dialog'));
  }

  public goto() {
    return this.page.goto('/manage/users');
  }
  public editButton(alias: string) {
    return new ButtonHarness(this.row(alias).getByTestId('user-edit'));
  }
  public deleteButton(alias: string) {
    return new ButtonHarness(this.row(alias).getByTestId('user-delete'));
  }
  public pushButton(alias: string) {
    return new ButtonHarness(this.row(alias).getByTestId('user-push'));
  }
  private row(alias: string) {
    return this.rows.filter({ hasText: alias });
  }
}
