import { aMap, aPlayerEvent, aPlayerTimeslot } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { PlayerEventDetailsPage } from '../pages/player-event-details.page';
import { PlayerEventsPage } from '../pages/player-events.page';

const upcoming = aPlayerEvent();
const past = aPlayerEvent({ id: 'last-week', date: '2030-06-07', isStarted: true });

test.beforeEach(async ({ api, signIn }) => {
  await signIn({ roles: ['player'] });
  api.events.stubGetPlayerEvents(respondWith => respondWith(200, { events: [upcoming, past] }));
  api.events.stubGetPlayerEvent(respondWith => respondWith(200, { event: upcoming }));
});

test('lists current and past events', async ({ page }) => {
  const events = new PlayerEventsPage(page);

  await events.goto();

  await expect(events.greeting).toHaveText('Hello Alice!');
  await expect(events.current).toHaveCount(1);
  await expect(events.current).toContainText('Friday, June 14, 2030');
  await expect(events.current).toContainText('Not registered');
  await expect(events.past).toContainText('Friday, June 7, 2030');
});

test('opens the details of an event', async ({ page }) => {
  const events = new PlayerEventsPage(page);
  await events.goto();

  await events.current.click();

  await expect(page).toHaveURL('/events/friday');
  await expect(new PlayerEventDetailsPage(page).info).toContainText('Jun 14, 2030');
});

test('registers with a fallback timeslot and unregisters', async ({ page, api }) => {
  api.events.stubUpdatePlayerEventRegistrations(respondWith => respondWith(200));
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');
  const early = details.timeslot('18:00');

  await early.register.toggle();
  await early.register.expectValue(true);
  await early.fallback.open();
  await early.fallback.clickItemByText('19:00');
  await early.fallback.expectSelectedItemText('19:00');
  await early.register.toggle();
  await early.register.expectValue(false);

  await expect
    .poll(() => api.events.updatePlayerEventRegistrationsRequests.map(x => x.body))
    .toEqual([
      { timeslotRegistrations: [{ timeslotId: 'slot18' }] },
      { timeslotRegistrations: [{ timeslotId: 'slot18', fallbackTimeslotId: 'slot19' }] },
      { timeslotRegistrations: [] },
    ]);
});

test('shows the own group once the event started', async ({ page, api }) => {
  const started = aPlayerEvent({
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
  });
  api.events.stubGetPlayerEvent(respondWith => respondWith(200, { event: started }));
  const details = new PlayerEventDetailsPage(page);

  await details.goto('friday');

  await expect(details.games).toContainText('abc');
  await expect(details.games).toContainText('Castle');
  await expect(details.games).toContainText('Player count:3', { useInnerText: false });
  await expect(details.registeredPlayers).toHaveText(['Bob']);
});

test('opens the external link of an event', async ({ page, context, api }) => {
  api.events.stubGetPlayerEvent(respondWith =>
    respondWith(200, { event: aPlayerEvent({ externalUri: 'https://example.com/event' }) })
  );
  await context.route('https://example.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: 'external event' })
  );
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');

  await details.externalLink.click();

  await expect(page).toHaveURL('https://example.com/event');
});

test('offers no external link when the event has none', async ({ page }) => {
  const details = new PlayerEventDetailsPage(page);

  await details.goto('friday');

  await expect(details.info).toContainText('Jun 14, 2030');
  await expect(details.externalLinkLabel).toBeHidden();
  await expect(details.externalLink.locator).toBeHidden();
});

test('lines the external link up with its label', async ({ page, api }) => {
  api.events.stubGetPlayerEvent(respondWith =>
    respondWith(200, { event: aPlayerEvent({ externalUri: 'https://example.com/event' }) })
  );
  const details = new PlayerEventDetailsPage(page);

  await details.goto('friday');

  const label = (await details.externalLinkLabel.boundingBox())!;
  const button = (await details.externalLink.locator.boundingBox())!;
  expect(Math.abs(label.y + label.height / 2 - (button.y + button.height / 2))).toBeLessThan(2);
});

test('clears a chosen fallback timeslot', async ({ page, api }) => {
  api.events.stubUpdatePlayerEventRegistrations(respondWith => respondWith(200));
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');
  const early = details.timeslot('18:00');
  await early.register.toggle();
  await early.fallback.open();
  await early.fallback.clickItemByText('19:00');

  await early.clearFallback.click();

  await expect(early.clearFallback).toBeHidden();
  await expect
    .poll(() => api.events.updatePlayerEventRegistrationsRequests.at(-1)?.body)
    .toEqual({ timeslotRegistrations: [{ timeslotId: 'slot18', fallbackTimeslotId: null }] });
  expect(api.events.updatePlayerEventRegistrationsRequests).toHaveLength(3);
});
