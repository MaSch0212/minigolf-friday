import { aSettings } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { Shell } from '../pages/shell.page';
import { UserSettingsPage } from '../pages/user-settings.page';

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  api.userSettings.stubGetUserSettings(respondWith => respondWith(200, { settings: aSettings() }));
});

test('shows the settings and remembers a changed language and theme', async ({ page, api }) => {
  const settings = new UserSettingsPage(page);
  await settings.goto();

  await test.step('shows the notification settings', async () => {
    await settings.pushNotifications.expectVisible();
    expect(api.userSettings.getUserSettingsRequests.length).toBeGreaterThan(0);
  });

  await test.step('changes the language and remembers it', async () => {
    await expect(settings.title).toHaveText('Settings');

    await settings.language.open();
    await settings.language.clickItemByText('Deutsch');
    await expect(settings.title).toHaveText('Einstellungen');
    await page.reload();
    await expect(settings.title).toHaveText('Einstellungen');
  });

  await test.step('names the menu button of a narrow screen in that language', async () => {
    const desktop = page.viewportSize()!;
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(new Shell(page).menuToggle).toHaveAccessibleName('Menü');
    await page.setViewportSize(desktop);

    await settings.language.open();
    await settings.language.clickItemByText('English');
    await expect(settings.title).toHaveText('Settings');
  });

  await test.step('changes the theme and remembers it', async () => {
    await expect(page.locator('body')).not.toHaveClass(/(^|\s)dark(\s|$)/);

    await settings.theme.open();
    await settings.theme.clickItemByText('Dark');

    await expect(page.locator('body')).toHaveClass(/(^|\s)dark(\s|$)/);
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/(^|\s)dark(\s|$)/);
    await settings.theme.expectSelectedItemText('Dark');
  });
});
