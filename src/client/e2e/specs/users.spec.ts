import { aUser } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { UsersPage } from '../pages/users.page';

const alice = aUser();
const bob = aUser({ id: 'bob', alias: 'Bob', roles: ['player'], hasPushSubscription: true });
const carol = aUser({ id: 'carol', alias: 'Carol', roles: ['player'] });

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  api.userAdministration.stubGetUsers(respondWith =>
    respondWith(200, { users: [alice, bob, carol] })
  );
});

test('lists administrators first, filters and deletes users', async ({ page, api }) => {
  api.userAdministration.stubDeleteUser(respondWith => respondWith(200));
  const users = new UsersPage(page);
  await users.goto();

  await test.step('lists administrators first and counts both', async () => {
    await expect(users.rows).toHaveText(['Alice', 'Bob', 'Carol']);
    await expect(users.adminCount).toHaveText('1');
    await expect(users.playerCount).toHaveText('2');
  });

  await test.step('filters the users', async () => {
    await users.filter.fill('car');
    await expect(users.rows).toHaveText(['Carol']);
    await users.filter.fill('');
    await expect(users.rows).toHaveText(['Alice', 'Bob', 'Carol']);
  });

  await test.step('deletes a user after confirmation', async () => {
    await users.deleteButton('Bob').click();
    await users.confirm.accept();

    await expect(users.rows).toHaveText(['Alice', 'Carol']);
    expect(api.userAdministration.deleteUserRequests.map(x => x.params)).toEqual([
      { userId: 'bob' },
    ]);
  });
});

test('adds a user with roles and preferences', async ({ page, api }) => {
  const dave = aUser({ id: 'dave', alias: 'Dave', roles: ['player', 'admin'] });
  api.userAdministration.stubCreateUser(respondWith =>
    respondWith(201, { user: dave, loginToken: 'dave-token' })
  );
  const users = new UsersPage(page);
  await users.goto();

  await users.add.click();
  await users.dialog.alias.fill('Dave');
  await users.dialog.isAdmin.toggle();
  await users.dialog.addAvoid.click();
  await users.dialog.avoidOptions.clickItemByText('Bob');
  await users.dialog.addPrefer.click();
  await users.dialog.preferOptions.clickItemByText('Carol');
  await users.dialog.save.click();

  await users.welcome.expectOpened();
  await users.welcome.done.click();
  await expect(users.rows).toHaveText(['Alice', 'Dave', 'Bob', 'Carol']);
  expect(api.userAdministration.createUserRequests.map(x => x.body)).toEqual([
    {
      alias: 'Dave',
      roles: ['player', 'admin'],
      playerPreferences: { avoid: ['bob'], prefer: ['carol'] },
    },
  ]);
});

test('shows the password and welcome dialog of a user and edits another', async ({ page, api }) => {
  api.userAdministration.stubGetUserLoginToken(respondWith =>
    respondWith(200, { loginToken: 'bob-token' })
  );
  api.userAdministration.stubUpdateUser(respondWith => respondWith(200));
  const users = new UsersPage(page);
  await users.goto();

  await test.step('shows the password and the welcome dialog', async () => {
    await users.editButton('Bob').click();
    await users.dialog.showLoginToken.click();
    await users.dialog.loginToken.expectValue('bob-token');
    await users.dialog.openWelcome.click();

    await users.welcome.expectOpened();
    await expect(users.welcome.title).toContainText('Bob');
    await users.welcome.done.click();
    await users.welcome.expectOpened(false);
    await page.keyboard.press('Escape');
    await users.dialog.expectOpened(false);
    // The app hears of the closing a moment later, and reopening before that is undone by it.
    // Hiding the password again is what it does then.
    await expect(users.dialog.loginToken.locator).toHaveAttribute('type', 'password');
  });

  await test.step('edits a user', async () => {
    await users.editButton('Carol').click();
    await users.dialog.alias.fill('Caroline');
    await users.dialog.isAdmin.toggle();
    await users.dialog.addAvoid.click();
    await users.dialog.avoidOptions.clickItemByText('Bob');
    await expect(users.dialog.avoided).toHaveText(['Bob']);
    await users.dialog.save.click();

    await users.dialog.expectOpened(false);
    await expect(users.rows).toHaveText(['Alice', 'Caroline', 'Bob']);
    const [request] = api.userAdministration.updateUserRequests;
    expect(request.params).toEqual({ userId: 'carol' });
    expect(request.body).toEqual({
      alias: 'Caroline',
      addRoles: ['admin'],
      removeRoles: [],
      playerPreferences: { addAvoid: ['bob'], removeAvoid: [], addPrefer: [], removePrefer: [] },
    });
  });
});

test('sends a push notification to a user', async ({ page, api }) => {
  api.notifications.stubSendNotification(respondWith => respondWith(200));
  const users = new UsersPage(page);
  await users.goto();

  await test.step('focuses the title whenever the dialog opens', async () => {
    await users.pushButton('Bob').click();
    await expect(users.push.subject.locator).toBeFocused();
    await page.keyboard.press('Escape');
    await users.push.expectOpened(false);
    await users.pushButton('Bob').click();
    await expect(users.push.subject.locator).toBeFocused();
  });

  await test.step('sends the notification', async () => {
    await users.push.subject.fill('Tee time');
    await users.push.message.fill('We start at six.');
    await users.push.send.click();

    await users.push.expectOpened(false);
    expect(api.notifications.sendNotificationRequests.map(x => x.body)).toEqual([
      { userId: 'bob', title: 'Tee time', body: 'We start at six.' },
    ]);
  });
});

test('picks a player from a list inside a dialog', async ({ page }) => {
  const users = new UsersPage(page);
  await users.goto();

  await users.add.click();
  await users.dialog.addAvoid.click();
  await users.dialog.avoidOptions.clickItemByText('Bob');

  await expect(users.dialog.avoided).toHaveText(['Bob']);
});
