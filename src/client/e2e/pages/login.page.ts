import { Page } from '@playwright/test';

import { ButtonHarness, InputHarness } from '../controls';

export class LoginPage {
  public readonly password: InputHarness;
  public readonly submit: ButtonHarness;

  constructor(public readonly page: Page) {
    this.password = new InputHarness(page.getByTestId('login-password'));
    this.submit = new ButtonHarness(page.getByTestId('login-submit'));
  }

  public goto() {
    return this.page.goto('/login');
  }

  public async signIn(password: string) {
    await this.password.fill(password);
    await this.submit.click();
  }
}
