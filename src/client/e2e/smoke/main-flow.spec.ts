import { Browser, Page, expect, test } from '@playwright/test';

import { ADMIN_LOGIN_TOKEN, SMOKE_URL } from './address';
import { SmokeApi } from './api';
import { disableAnimations } from '../fixtures/no-animations';
import { EventDetailsPage } from '../pages/event-details.page';
import { EventsPage } from '../pages/events.page';
import { LoginPage } from '../pages/login.page';
import { MapsPage } from '../pages/maps.page';
import { PlayerEventDetailsPage } from '../pages/player-event-details.page';
import { UsersPage } from '../pages/users.page';

const MAPS = ['Pirate Bay', 'Jungle Run', 'Space Port'];
const TIMES = ['20:00', '21:00', '22:00'] as const;
type Time = (typeof TIMES)[number];

type Registration = { time: Time; fallback?: Time };

/** What the 36 players registered through the API choose, in turns. */
const API_CHOICES: Registration[][] = [
  [{ time: '20:00' }],
  [{ time: '22:00' }],
  [{ time: '21:00' }],
  [{ time: '20:00' }, { time: '22:00' }],
  [{ time: '21:00', fallback: '22:00' }],
  [{ time: '21:00', fallback: '20:00' }],
];

/**
 * The built-in admin is not a player, but the app opens the player's event list after every sign-in.
 */
const ADMIN_EXPECTED_ERROR = `403 GET ${SMOKE_URL}/api/events`;

const player = (number: number) => `Player ${String(number).padStart(2, '0')}`;

/** Opens a browser of its own and signs in, like another person on another device. */
async function signedIn(browser: Browser, loginToken: string, errors: string[]) {
  const context = await browser.newContext();
  await disableAnimations(context);
  await context.addInitScript(() => {
    localStorage.setItem('minigolf-friday-manager-lang', 'en');
    // Keeps the question about notifications out of the way.
    localStorage.setItem('has_configured_push', 'true');
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(`${page.url()}: ${error.message}`));
  page.on('response', response => {
    if (response.url().includes('/api/') && response.status() >= 400) {
      errors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });

  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(loginToken);
  await expect(page).toHaveURL(/\/events$/);
  return page;
}

/** Runs an action and waits until the server has accepted the registration it causes. */
async function saved(page: Page, action: () => Promise<unknown>) {
  const response = page.waitForResponse(
    x => x.url().endsWith('/registrations') && x.request().method() === 'POST'
  );
  await action();
  expect((await response).ok()).toBe(true);
}

/** A date and a time as the app's inputs take them in the test's locale and time zone. */
function inputValues(date: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map(x => [x.type, x.value])
  );
  const day = `${parts['month']}/${parts['day']}/${parts['year']}`;
  return { day, dayAndTime: `${day} ${parts['hour']}:${parts['minute']}` };
}

test('a Friday from empty database to started event', async ({ browser, request }) => {
  const errors: string[] = [];
  const api = await SmokeApi.signedInAsAdmin(request);
  const admin = await signedIn(browser, ADMIN_LOGIN_TOKEN, errors);
  const loginTokens = new Map<string, string>();
  const userIds = new Map<string, string>();

  await test.step('create 3 maps', async () => {
    const maps = new MapsPage(admin);
    await maps.goto();
    for (const name of MAPS) {
      await maps.add.click();
      await maps.dialog.name.fill(name);
      await maps.dialog.save.click();
      await maps.dialog.expectOpened(false);
      await expect(maps.rows.filter({ hasText: name })).toBeVisible();
    }
    await expect(maps.rows).toHaveCount(3);
  });

  await test.step('create 1 player in the UI and 37 through the API', async () => {
    const users = new UsersPage(admin);
    await users.goto();
    await users.add.click();
    await users.dialog.alias.fill(player(1));
    await users.dialog.save.click();
    await users.welcome.expectOpened();
    await users.welcome.done.click();

    // The admin hands out the password the app generated.
    await users.editButton(player(1)).click();
    await users.dialog.showLoginToken.click();
    const token = admin.getByTestId('user-token');
    await expect(token).toHaveAttribute('type', 'text');
    loginTokens.set(player(1), await token.inputValue());

    for (let number = 2; number <= 38; number++) {
      const id = await api.createPlayer(player(number));
      userIds.set(player(number), id);
      loginTokens.set(player(number), await api.loginTokenOf(id));
    }

    await users.goto();
    await expect(users.rows).toHaveCount(38);
  });

  // The form takes whole minutes. Everyone has to have registered by then.
  const deadline = new Date(Math.ceil((Date.now() + 90_000) / 60_000) * 60_000);
  const details = new EventDetailsPage(admin);
  let eventId = '';

  await test.step('create an event with 3 timeslots', async () => {
    const events = new EventsPage(admin);
    await events.goto();
    await events.add.click();
    const tomorrow = new Date(deadline.getTime() + 24 * 60 * 60 * 1000);
    await events.dialog.date.fill(inputValues(tomorrow).day);
    await events.dialog.deadline.fill(inputValues(deadline).dayAndTime);
    await events.dialog.save.click();

    // The app opens the new event.
    await expect(admin).toHaveURL(/\/manage\/events\/[^/]+$/);
    await expect(details.info).toBeVisible();
    eventId = new URL(admin.url()).pathname.split('/').pop() ?? '';

    for (const [index, time] of TIMES.entries()) {
      await details.addTimeslot.click();
      await details.timeslotDialog.time.fill(time);
      await details.timeslotDialog.map.open();
      await details.timeslotDialog.map.clickItemByText(MAPS[index]);
      if (time === '21:00') await details.timeslotDialog.fallbackAllowed.toggle();
      await details.timeslotDialog.save.click();
      await details.timeslotDialog.expectOpened(false);
      await expect(details.timeslots.filter({ hasText: time })).toContainText(MAPS[index]);
    }
  });

  await test.step('release the event', async () => {
    await details.commit.click();
    await details.confirm.accept();
    await expect(admin.getByTestId('event-commit')).toBeHidden();
    expect((await api.event(eventId)).staged).toBeFalsy();
  });

  const event = await api.event(eventId);
  const timeslotId = (time: Time) => {
    const timeslot = event.timeslots.find(x => x.time.startsWith(time));
    if (!timeslot) throw new Error(`The event has no timeslot at ${time}.`);
    return timeslot.id;
  };
  const expected = new Map<Time, string[]>(TIMES.map(x => [x, []]));
  let fallbackPlayer!: PlayerEventDetailsPage;
  let doublePlayer!: PlayerEventDetailsPage;

  await test.step('register at 21:00 with a fallback in the UI', async () => {
    const page = await signedIn(browser, loginTokens.get(player(1))!, errors);
    fallbackPlayer = new PlayerEventDetailsPage(page);
    await fallbackPlayer.goto(eventId);

    const late = fallbackPlayer.timeslot('21:00');
    await saved(page, () => late.register.toggle());
    await late.fallback.open();
    await saved(page, () => late.fallback.clickItemByText('20:00'));

    await page.reload();
    await late.register.expectValue(true);
    await late.fallback.expectSelectedItemText('20:00');
    expected.get('21:00')!.push(player(1));
  });

  await test.step('register at 20:00 and 22:00 in the UI', async () => {
    const page = await signedIn(browser, loginTokens.get(player(2))!, errors);
    doublePlayer = new PlayerEventDetailsPage(page);
    await doublePlayer.goto(eventId);

    for (const time of ['20:00', '22:00'] as const) {
      await saved(page, () => doublePlayer.timeslot(time).register.toggle());
    }

    await page.reload();
    await doublePlayer.timeslot('20:00').register.expectValue(true);
    await doublePlayer.timeslot('21:00').register.expectValue(false);
    await doublePlayer.timeslot('22:00').register.expectValue(true);
    expected.get('20:00')!.push(player(2));
    expected.get('22:00')!.push(player(2));
  });

  await test.step('register the other 36 players through the API', async () => {
    for (let number = 3; number <= 38; number++) {
      const choice = API_CHOICES[(number - 3) % API_CHOICES.length];
      await api.register(
        loginTokens.get(player(number))!,
        eventId,
        choice.map(x => ({
          timeslotId: timeslotId(x.time),
          fallbackTimeslotId: x.fallback ? timeslotId(x.fallback) : null,
        }))
      );
      for (const { time } of choice) expected.get(time)!.push(player(number));
    }
  });

  // The API only knows ids; the player created in the UI is the one id not seen yet.
  const registered = await api.event(eventId);
  const knownIds = new Set(userIds.values());
  const uiUserId = registered.timeslots.flatMap(x => x.playerIds).find(id => !knownIds.has(id))!;
  userIds.set(player(1), uiUserId);
  const idsAt = (time: Time) =>
    expected
      .get(time)!
      .map(alias => userIds.get(alias)!)
      .sort();

  expect(new Set([...expected.values()].flat()).size).toBe(38);
  for (const time of TIMES) {
    const timeslot = registered.timeslots.find(x => x.id === timeslotId(time))!;
    expect([...timeslot.playerIds].sort(), `players at ${time}`).toEqual(idsAt(time));
  }

  await test.step('build the groups once the registration is closed', async () => {
    await admin.waitForTimeout(Math.max(0, deadline.getTime() - Date.now()) + 2000);
    await admin.reload();
    await details.buildGroups.click();

    // Groups of at most 5 players.
    const groupCount = TIMES.reduce((sum, x) => sum + Math.ceil(expected.get(x)!.length / 5), 0);
    await expect(details.groups).toHaveCount(groupCount);

    const grouped = await api.event(eventId);
    for (const time of TIMES) {
      const instances = grouped.timeslots.find(x => x.id === timeslotId(time))!.instances;
      expect(instances.flatMap(x => x.playerIds).sort(), `grouped at ${time}`).toEqual(idsAt(time));
      for (const instance of instances) expect(instance.playerIds.length).toBeLessThanOrEqual(5);
    }
    for (const alias of userIds.keys()) {
      await expect(details.groups.filter({ hasText: alias }).first()).toBeVisible();
    }
  });

  await test.step('complete the event', async () => {
    await details.start.click();
    await details.confirm.accept();
    await expect(admin.getByTestId('event-start')).toBeHidden();
    expect((await api.event(eventId)).startedAt).toBeTruthy();
  });

  await test.step('show the players their games', async () => {
    await fallbackPlayer.page.reload();
    await expect(fallbackPlayer.games).toHaveCount(1);
    await expect(fallbackPlayer.games).toContainText(['21:00']);

    await doublePlayer.page.reload();
    await expect(doublePlayer.games).toHaveCount(2);
    await expect(doublePlayer.games).toContainText(['20:00', '22:00']);
  });

  expect(
    errors.filter(x => x !== ADMIN_EXPECTED_ERROR),
    'errors in the browser'
  ).toEqual([]);
});
