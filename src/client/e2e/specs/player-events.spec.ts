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

test('lists current and past events, loads older ones and opens one', async ({ page, api }) => {
  // A first page that is longer than the screen, and one older event on the second.
  const older = Array.from({ length: 24 }, (_, i) =>
    aPlayerEvent({ id: `may-${i}`, date: `2030-05-${String(28 - i).padStart(2, '0')}` })
  );
  const oldest = aPlayerEvent({ id: 'april', date: '2030-04-05' });
  api.events.stubGetPlayerEvents((respondWith, request) =>
    respondWith(
      200,
      request.params.continuation
        ? { events: [oldest] }
        : { events: [upcoming, past, ...older], continuation: '20300505' }
    )
  );
  const events = new PlayerEventsPage(page);
  const details = new PlayerEventDetailsPage(page);
  await events.goto();

  await test.step('lists current and past events', async () => {
    await expect(events.greeting).toHaveText('Hello Alice!');
    await expect(events.current).toHaveCount(1);
    await expect(events.current).toContainText('Friday, June 14, 2030');
    await expect(events.current).toContainText('Not registered');
    await expect(events.past.first()).toContainText('Friday, June 7, 2030');
    await expect(events.past).toHaveCount(25);
    expect(api.events.getPlayerEventsRequests).toHaveLength(1);
  });

  await test.step('loads older events when scrolled to the end', async () => {
    await events.past.last().scrollIntoViewIfNeeded();

    await expect(events.past).toHaveCount(26);
    await expect(events.past.last()).toContainText('April 5, 2030');
    expect(api.events.getPlayerEventsRequests.map(x => x.params.continuation)).toEqual([
      undefined,
      '20300505',
    ]);
  });

  await test.step('opens the details, without an external link as there is none', async () => {
    await events.current.click();

    await expect(page).toHaveURL('/events/friday');
    await expect(details.info).toContainText('Jun 14, 2030');
    await expect(details.externalLinkLabel).toBeHidden();
    await expect(details.externalLink.locator).toBeHidden();
  });

  await test.step('moves an event to the past once its day is over', async () => {
    await page.goBack();
    await expect(events.current).toHaveCount(1);
    // The page has been open for a while: the day is not only checked once after opening.
    await page.clock.fastForward('01:01');

    await page.clock.fastForward('17:00:00');

    await expect(events.current).toHaveCount(0);
  });
});

test('registers, chooses and clears a fallback timeslot and unregisters', async ({ page, api }) => {
  api.events.stubUpdatePlayerEventRegistrations(respondWith => respondWith(200));
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');
  const early = details.timeslot('18:00');
  const chooseFallback = async () => {
    await early.fallback.open();
    await early.fallback.clickItemByText('19:00');
    await early.fallback.expectSelectedItemText('19:00');
  };

  await early.register.toggle();
  await early.register.expectValue(true);
  await chooseFallback();
  await early.clearFallback.click();
  await expect(early.clearFallback).toBeHidden();
  await chooseFallback();
  await early.register.toggle();
  await early.register.expectValue(false);

  const registered = (fallbackTimeslotId?: string | null) => ({
    timeslotRegistrations: [
      { timeslotId: 'slot18', ...(fallbackTimeslotId !== undefined && { fallbackTimeslotId }) },
    ],
  });
  await expect
    .poll(() => api.events.updatePlayerEventRegistrationsRequests.map(x => x.body))
    .toEqual([
      registered(),
      registered('slot19'),
      registered(null),
      registered('slot19'),
      { timeslotRegistrations: [] },
    ]);

  await test.step('closes the registration when the deadline passes', async () => {
    await early.register.expectDisabled(false);

    await page.clock.fastForward('07:00:01');

    await early.register.expectDisabled(true);
  });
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

test('opens the external link of an event, which lines up with its label', async ({
  page,
  context,
  api,
}) => {
  api.events.stubGetPlayerEvent(respondWith =>
    respondWith(200, { event: aPlayerEvent({ externalUri: 'https://example.com/event' }) })
  );
  await context.route('https://example.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: 'external event' })
  );
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');

  await test.step('lines the link up with its label', async () => {
    const label = (await details.externalLinkLabel.boundingBox())!;
    const button = (await details.externalLink.locator.boundingBox())!;
    expect(Math.abs(label.y + label.height / 2 - (button.y + button.height / 2))).toBeLessThan(2);
  });

  await test.step('opens the link', async () => {
    await details.externalLink.click();

    await expect(page).toHaveURL('https://example.com/event');
  });
});
