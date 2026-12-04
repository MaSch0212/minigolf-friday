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

  for (const [label, url] of [
    ['Maps', '/manage/maps'],
    ['Users', '/manage/users'],
    ['Events', '/manage/events'],
    ['Settings', '/user-settings'],
    ['Home', '/events'],
  ]) {
    await shell.menu.getItemByLabel(label).click();
    await expect(page).toHaveURL(url);
  }
});

test('the player header reaches home and settings', async ({ page, signIn }) => {
  await signIn({ roles: ['player'] });
  const shell = new Shell(page);
  await page.goto('/events');

  await shell.settings.click();
  await expect(page).toHaveURL('/user-settings');
  await shell.home.click();
  await expect(page).toHaveURL('/events');
});

test('a player cannot open administration pages', async ({ page, signIn }) => {
  await signIn({ roles: ['player'] });

  await page.goto('/manage/maps');

  await expect(page).toHaveURL('/unauthorized?url=%2Fmanage%2Fmaps');
  await expect(new Shell(page).unauthorized).toBeVisible();
});
