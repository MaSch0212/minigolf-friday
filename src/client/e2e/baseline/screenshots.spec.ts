import { join, resolve } from 'node:path';

import { Page, TestInfo } from '@playwright/test';

import { maps, stubLookups, users as lookupUsers } from '../fixtures/admin';
import {
  aMap,
  aPlayerEvent,
  aPlayerTimeslot,
  aSettings,
  aTimeslot,
  anEvent,
} from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';
import { EventTimeslotPage } from '../pages/event-timeslot.page';
import { EventsPage } from '../pages/events.page';
import { LoginPage } from '../pages/login.page';
import { MapsPage } from '../pages/maps.page';
import { PlayerEventDetailsPage } from '../pages/player-event-details.page';
import { PlayerEventsPage } from '../pages/player-events.page';
import { UserSettingsPage } from '../pages/user-settings.page';
import { UsersPage } from '../pages/users.page';

const root =
  process.env['BASELINE_DIR'] ??
  resolve(import.meta.dirname, '../../../../docs/superpowers/ui-baseline');

/** Waits for overlays to settle, then saves the viewport. */
async function shot(page: Page, info: TestInfo, name: string) {
  await page.waitForTimeout(600);
  await page.screenshot({
    path: join(root, info.project.name, `${name}.jpg`),
    quality: 80,
    animations: 'disabled',
    scale: 'css',
    caret: 'hide',
  });
}

const players = lookupUsers.map(x => x.id);
const groups = [
  { id: 'first', groupCode: 'abc', playerIds: ['alice', 'bob'] },
  { id: 'second', groupCode: 'def', playerIds: ['carol'] },
];
const staged = anEvent({
  staged: true,
  timeslots: [aTimeslot({ playerIds: ['bob'] }), aTimeslot({ id: 'slot19', time: '19:00' })],
});
const built = anEvent({
  registrationDeadline: '2030-06-14T09:00:00+02:00',
  timeslots: [aTimeslot({ playerIds: players, instances: groups })],
});

test.beforeEach(({ api }) => {
  stubLookups(api);
  api.userSettings.stubGetUserSettings(respondWith => respondWith(200, { settings: aSettings() }));
  api.events.stubGetPlayerEvents(respondWith =>
    respondWith(200, {
      events: [aPlayerEvent(), aPlayerEvent({ id: 'past', date: '2030-06-07', isStarted: true })],
    })
  );
  api.eventAdministration.stubGetEvents(respondWith =>
    respondWith(200, {
      events: [anEvent(), anEvent({ id: 'next', date: '2030-06-21', staged: true })],
    })
  );
  api.eventAdministration.stubSetEventInstancesEditing(respondWith => respondWith(200));
});

test('login', async ({ page }, info) => {
  const login = new LoginPage(page);
  await login.goto();
  await shot(page, info, 'login');
  await login.password.fill('secret');
  await shot(page, info, 'login-filled');
});

test('player events', async ({ page, api, signIn }, info) => {
  await signIn({ roles: ['player'] });
  api.events.stubGetPlayerEvent(respondWith =>
    respondWith(200, {
      event: aPlayerEvent({
        externalUri: 'https://example.com/event',
        timeslots: [
          aPlayerTimeslot({ isRegistered: true }),
          aPlayerTimeslot({ id: 'slot19', time: '19:00', isFallbackAllowed: false }),
        ],
      }),
    })
  );
  const events = new PlayerEventsPage(page);
  await events.goto();
  await expect(events.current).toHaveCount(1);
  await shot(page, info, 'player-events');
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');
  await expect(details.info).toBeVisible();
  await shot(page, info, 'player-event-details');
  await details.timeslot('18:00').fallback.open();
  await shot(page, info, 'player-event-details-select-open');
});

test('player event started', async ({ page, api, signIn }, info) => {
  await signIn({ roles: ['player'] });
  api.events.stubGetPlayerEvent(respondWith =>
    respondWith(200, {
      event: aPlayerEvent({
        isStarted: true,
        registrationDeadline: '2030-06-14T09:00:00+02:00',
        timeslots: [
          aPlayerTimeslot({
            isRegistered: true,
            instance: { id: 'group', groupCode: 'abc', map: aMap(), playerAmount: 3 },
          }),
        ],
        playerEventRegistrations: [
          { userId: 'bob', userAlias: 'Bob', registeredTimeslotIds: ['slot18'] },
        ],
      }),
    })
  );
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');
  await expect(details.games.first()).toBeVisible();
  await shot(page, info, 'player-event-started');
});

test('user settings', async ({ page, signIn }, info) => {
  await signIn();
  const settings = new UserSettingsPage(page);
  await settings.goto();
  await settings.pushNotifications.expectVisible();
  await shot(page, info, 'settings');
  await settings.language.open();
  await shot(page, info, 'settings-select-open');
});

test('maps', async ({ page, signIn }, info) => {
  await signIn();
  const mapsPage = new MapsPage(page);
  await mapsPage.goto();
  await shot(page, info, 'maps');
  await mapsPage.add.click();
  await mapsPage.dialog.expectOpened();
  await shot(page, info, 'maps-dialog');
  await mapsPage.dialog.name.fill('x');
  await mapsPage.dialog.name.clear();
  await mapsPage.dialog.name.blur();
  await shot(page, info, 'maps-dialog-invalid');
  await mapsPage.dialog.close();
  await mapsPage.deleteButton('Castle').click();
  await mapsPage.confirm.expectOpened();
  await shot(page, info, 'maps-confirm');
});

test('maps loading error', async ({ page, api, signIn }, info) => {
  await signIn();
  api.mapAdministration.stubGetMaps(respondWith => respondWith(500));
  await page.goto('/manage/maps');
  await shot(page, info, 'maps-error-message');
});

test('users', async ({ page, api, signIn }, info) => {
  await signIn();
  api.userAdministration.stubGetUserLoginToken(respondWith =>
    respondWith(200, { loginToken: 'alice-token' })
  );
  const users = new UsersPage(page);
  await users.goto();
  await shot(page, info, 'users');
  await users.editButton('Alice').click();
  await users.dialog.expectOpened();
  await shot(page, info, 'users-dialog');
  await users.dialog.addAvoid.click();
  await shot(page, info, 'users-dialog-popover-listbox');
  await users.dialog.avoidOptions.clickItemByText('Bob');
  await users.dialog.showLoginToken.click();
  await users.dialog.loginToken.expectValue('alice-token');
  await shot(page, info, 'users-dialog-filled');
  await users.dialog.openWelcome.click();
  await users.welcome.expectOpened();
  await shot(page, info, 'users-welcome-dialog');
});

test('users push', async ({ page, api, signIn }, info) => {
  await signIn();
  api.userAdministration.stubGetUsers(respondWith =>
    respondWith(200, { users: [{ ...lookupUsers[1], hasPushSubscription: true }] })
  );
  const users = new UsersPage(page);
  await users.goto();
  await users.pushButton('Bob').click();
  await users.push.expectOpened();
  await shot(page, info, 'users-push-dialog');
});

test('events', async ({ page, signIn }, info) => {
  await signIn();
  const events = new EventsPage(page);
  await events.goto();
  await shot(page, info, 'events');
  await events.add.click();
  await events.dialog.expectOpened();
  await shot(page, info, 'events-dialog');
  const calendar = async (testId: string) => {
    // Touch devices get a button that opens the calendar in a dialog of its own.
    const picker = page.getByTestId(`${testId}-picker`);
    if (await picker.isVisible()) {
      await picker.click();
    } else {
      await page.getByTestId(testId).locator('input').focus();
    }
  };
  const leave = async () => {
    if (info.project.use.hasTouch) {
      await page.keyboard.press('Escape');
    } else {
      await page.locator(':focus').blur();
    }
  };
  await calendar('event-date');
  await shot(page, info, 'events-dialog-calendar-open');
  await leave();
  await events.dialog.date.fill('06/28/2030');
  await calendar('event-deadline');
  await shot(page, info, 'events-dialog-datetime-open');
});

test('event details', async ({ page, api, signIn }, info) => {
  await signIn();
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: staged }));
  const details = new EventDetailsPage(page);
  await details.goto('friday');
  await shot(page, info, 'event-details');
  await details.commit.hover();
  await details.page.getByTestId('timeslot-edit').first().hover();
  await shot(page, info, 'event-details-tooltip');
  await details.addTimeslot.click();
  await details.timeslotDialog.expectOpened();
  await shot(page, info, 'timeslot-dialog');
  await details.timeslotDialog.time.focus();
  await shot(page, info, 'timeslot-dialog-time-open');
  await details.timeslotDialog.map.open();
  await shot(page, info, 'timeslot-dialog-select-open');
  await details.timeslotDialog.map.clickItemByText(maps[1].name);
  await details.timeslotDialog.close();
  await details.editLink.click();
  await details.linkDialog.expectOpened();
  await shot(page, info, 'link-dialog');
  await details.linkDialog.close();
  await details.delete.click();
  await details.confirm.expectOpened();
  await shot(page, info, 'event-details-confirm');
});

test('event groups', async ({ page, api, signIn }, info) => {
  await signIn();
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: built }));
  const details = new EventDetailsPage(page);
  await details.goto('friday');
  await shot(page, info, 'event-groups');
  await details.editGroups.click();
  await details.groupsDialog.expectOpened();
  await shot(page, info, 'groups-dialog');
  await details.groupsDialog.group('abc').editPlayer('Bob').click();
  await shot(page, info, 'groups-dialog-popover');
});

test('event timeslot', async ({ page, api, signIn }, info) => {
  await signIn();
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: staged }));
  api.eventAdministration.stubCreatePreconfiguration(respondWith =>
    respondWith(201, { preconfiguration: { id: 'group', playerIds: [] } })
  );
  api.events.stubPatchPlayerEventRegistrations(respondWith => respondWith(200));
  const timeslot = new EventTimeslotPage(page);
  await timeslot.goto('friday', 'slot18');
  await shot(page, info, 'timeslot');
  await timeslot.addPreconfiguration.click();
  const panel = timeslot.preconfigurations.getPanelByIndex(0);
  await shot(page, info, 'timeslot-accordion-closed');
  await panel.toggle();
  await shot(page, info, 'timeslot-accordion-open');
  await timeslot.preconfiguredPlayerSelect.open();
  await shot(page, info, 'timeslot-select-filter-open');
  await timeslot.preconfiguredPlayerSelect.close();
  await timeslot.addRegisteredPlayer.click();
  await shot(page, info, 'timeslot-popover-listbox');
  await timeslot.registeredPlayerOptions.clickItemByText('Carol');
  await timeslot.toasts.expectToastCount(1);
  await shot(page, info, 'timeslot-toast');
});

test('notification prompt', async ({ page, context, signIn }, info) => {
  await signIn();
  await context.addInitScript(() => localStorage.removeItem('has_configured_push'));
  await context.grantPermissions(['notifications']);
  await page.goto('/events');
  await page.clock.runFor(5000);
  await shot(page, info, 'notification-prompt');
});

test('loading', async ({ page, context, signIn }, info) => {
  await signIn();
  // Never answered, so the page stays in its loading state.
  await context.route('**/api/**', () => {});
  await page.goto('/manage/maps');
  await shot(page, info, 'loading');
});

test('unauthorized and not found', async ({ page, signIn }, info) => {
  await signIn({ roles: ['player'] });
  await page.goto('/manage/maps');
  await shot(page, info, 'unauthorized');
  await page.goto('/nowhere');
  await shot(page, info, 'not-found');
});
