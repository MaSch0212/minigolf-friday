import { aSettings } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { UserSettingsPage } from '../pages/user-settings.page';

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  api.userSettings.stubGetUserSettings(respondWith => respondWith(200, { settings: aSettings() }));
});

test('changes the language and remembers it', async ({ page }) => {
  const settings = new UserSettingsPage(page);
  await settings.goto();
  await expect(settings.title).toHaveText('Settings');

  await settings.language.open();
  await settings.language.clickItemByText('Deutsch');
  await expect(settings.title).toHaveText('Einstellungen');
  await page.reload();
  await expect(settings.title).toHaveText('Einstellungen');

  await settings.language.open();
  await settings.language.clickItemByText('English');
  await expect(settings.title).toHaveText('Settings');
});

test('changes the theme and remembers it', async ({ page }) => {
  const settings = new UserSettingsPage(page);
  await settings.goto();
  await expect(page.locator('body')).not.toHaveClass(/(^|\s)dark(\s|$)/);

  await settings.theme.open();
  await settings.theme.clickItemByText('Dark');

  await expect(page.locator('body')).toHaveClass(/(^|\s)dark(\s|$)/);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/(^|\s)dark(\s|$)/);
  await settings.theme.expectSelectedItemText('Dark');
});

test('shows the notification settings', async ({ page, api }) => {
  const settings = new UserSettingsPage(page);

  await settings.goto();

  await settings.pushNotifications.expectVisible();
  expect(api.userSettings.getUserSettingsRequests.length).toBeGreaterThan(0);
});
