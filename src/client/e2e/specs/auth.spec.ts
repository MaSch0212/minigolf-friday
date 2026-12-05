import { NOW, aSettings, aUser } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { LoginPage } from '../pages/login.page';
import { UserSettingsPage } from '../pages/user-settings.page';

test.beforeEach(({ api }) => {
  api.authentication.stubGetToken(respondWith =>
    respondWith(200, {
      token: 'jwt',
      tokenExpiration: new Date(NOW.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      user: aUser(),
    })
  );
  api.events.stubGetPlayerEvents(respondWith => respondWith(200, { events: [] }));
  api.mapAdministration.stubGetMaps(respondWith => respondWith(200, { maps: [] }));
  api.userSettings.stubGetUserSettings(respondWith => respondWith(200, { settings: aSettings() }));
});

test('signs in with the password, stays signed in and signs out', async ({ page, api }) => {
  await test.step('signs in', async () => {
    const login = new LoginPage(page);
    await login.goto();

    await login.signIn('secret');

    await expect(page).toHaveURL('/events');
    await expect(page.getByText('Alice')).toBeVisible();
    expect(api.authentication.getTokenRequests.map(x => x.body)).toEqual([
      { loginToken: 'secret' },
    ]);
  });

  await test.step('stays signed in after a reload', async () => {
    await page.reload();

    await expect(page).toHaveURL('/events');
    await expect(page.getByText('Alice')).toBeVisible();
  });

  await test.step('signs out from the settings', async () => {
    const settings = new UserSettingsPage(page);
    await settings.goto();

    await settings.signOut.click();

    await expect(page).toHaveURL('/login');
    await page.goto('/events');
    await expect(page).toHaveURL(/\/login/);
  });
});

// Pins what happens today, so that the expected failure below cannot hide other breakage.
test('lands on the events page after signing in from a deep link', async ({ page }) => {
  await page.goto('/manage/maps');
  await expect(page).toHaveURL('/login');

  await new LoginPage(page).signIn('secret');

  await expect(page).toHaveURL('/events');
});

test('[known bug] returns to the requested page after signing in', async ({ page }) => {
  // Known bug, not fixed here: when signed out, the anonymous `/.well-known` request goes
  // through the auth interceptor, which signs out and navigates to `/login` without the
  // `returnUrl`. Signing in then lands on the events page.
  test.fail(true, 'Known bug: a signed out visitor loses the returnUrl.');
  await page.goto('/manage/maps');

  await new LoginPage(page).signIn('secret');

  await expect(page).toHaveURL('/manage/maps');
});
