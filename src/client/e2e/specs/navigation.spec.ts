import { stubLookups } from '../fixtures/admin';
import { aSettings } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { Shell } from '../pages/shell.page';

test.beforeEach(({ api }) => {
  stubLookups(api);
  api.events.stubGetPlayerEvents(respondWith => respondWith(200, { events: [] }));
  api.eventAdministration.stubGetEvents(respondWith => respondWith(200, { events: [] }));
  api.userSettings.stubGetUserSettings(respondWith => respondWith(200, { settings: aSettings() }));
});

test('the admin menu reaches every page', async ({ page, signIn }) => {
  await signIn();
  const shell = new Shell(page);
  await page.goto('/events');

  await test.step('the menu button opens and closes the menu', async () => {
    const item = shell.menu.getItemByLabel('Maps');
    await shell.menuToggle.tap();
    await expect(item).toBeVisible();
    await shell.menuToggle.tap();
    await expect(item).toBeHidden();
  });

  for (const [label, url] of [
    ['Maps', '/manage/maps'],
    ['Users', '/manage/users'],
    ['Events', '/manage/events'],
    ['Settings', '/user-settings'],
    ['Home', '/events'],
  ]) {
    await shell.openFromMenu(label);
    await expect(page).toHaveURL(url);
  }
});

test('a player reaches home and settings but no administration pages', async ({ page, signIn }) => {
  await signIn({ roles: ['player'] });
  const shell = new Shell(page);
  await page.goto('/events');

  await test.step('the header reaches home and settings', async () => {
    await shell.settings.click();
    await expect(page).toHaveURL('/user-settings');
    await shell.home.click();
    await expect(page).toHaveURL('/events');
  });

  await test.step('administration pages are refused', async () => {
    await page.goto('/manage/maps');

    await expect(page).toHaveURL('/unauthorized?url=%2Fmanage%2Fmaps');
    await expect(shell.unauthorized).toBeVisible();
  });
});
