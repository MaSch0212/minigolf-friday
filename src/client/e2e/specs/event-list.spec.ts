import { stubLookups } from '../fixtures/admin';
import { anEvent } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';
import { EventsPage } from '../pages/events.page';

const staged = anEvent({ id: 'next-week', date: '2030-06-21', staged: true });

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  api.eventAdministration.stubGetEvents(respondWith =>
    respondWith(200, { events: [anEvent(), staged] })
  );
});

test('lists the events, loads older ones and creates one', async ({ page, api }) => {
  // A first page that is longer than the screen, and one older event on the second.
  const older = Array.from({ length: 24 }, (_, i) =>
    anEvent({ id: `may-${i}`, date: `2030-05-${String(28 - i).padStart(2, '0')}` })
  );
  api.eventAdministration.stubGetEvents((respondWith, request) =>
    respondWith(
      200,
      request.params.continuation
        ? { events: [anEvent({ id: 'april', date: '2030-04-05' })] }
        : { events: [anEvent(), staged, ...older], continuation: '20300505' }
    )
  );
  const created = anEvent({ id: 'new', date: '2030-06-28', staged: true });
  api.eventAdministration.stubCreateEvent(respondWith => respondWith(201, { event: created }));
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: created }));
  stubLookups(api);
  const events = new EventsPage(page);
  await events.goto();

  await test.step('lists the events and marks staged ones', async () => {
    await expect(events.rows).toHaveCount(26);
    await expect(events.rows.nth(0)).toHaveText('Friday, June 21, 2030 - staged');
    await expect(events.rows.nth(1)).toHaveText('Friday, June 14, 2030');
    expect(api.eventAdministration.getEventsRequests).toHaveLength(1);
  });

  await test.step('loads older events when scrolled to the end', async () => {
    await events.rows.last().scrollIntoViewIfNeeded();

    await expect(events.rows).toHaveCount(27);
    await expect(events.rows.last()).toHaveText('Friday, April 5, 2030');
    expect(api.eventAdministration.getEventsRequests.map(x => x.params.continuation)).toEqual([
      undefined,
      '20300505',
    ]);
  });

  await test.step('creates an event with the suggested registration deadline', async () => {
    await events.add.click();
    await events.dialog.date.fill('06/28/2030');
    await events.dialog.deadline.expectValue('06/28/2030 19:45');
    await events.dialog.save.click();

    // The app continues on the page of the new event.
    await expect(page).toHaveURL('/manage/events/new');
    await expect(new EventDetailsPage(page).info).toContainText('Jun 28, 2030');
    expect(api.eventAdministration.createEventRequests.map(x => x.body)).toEqual([
      { date: '2030-06-28', registrationDeadline: '2030-06-28T17:45:00.000Z' },
    ]);
  });
});

test('creates an event with a date typed in German format', async ({ page, context, api }) => {
  await context.addInitScript(() => localStorage.setItem('minigolf-friday-manager-lang', 'de'));
  const created = anEvent({ id: 'new', date: '2030-06-28', staged: true });
  api.eventAdministration.stubCreateEvent(respondWith => respondWith(201, { event: created }));
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: created }));
  stubLookups(api);
  const events = new EventsPage(page);
  await events.goto();

  await events.add.click();
  await events.dialog.date.fill('28.06.2030');
  await events.dialog.deadline.expectValue('28.06.2030 19:45');
  await events.dialog.save.click();

  await expect(page).toHaveURL('/manage/events/new');
  expect(api.eventAdministration.createEventRequests.map(x => x.body)).toEqual([
    { date: '2030-06-28', registrationDeadline: '2030-06-28T17:45:00.000Z' },
  ]);
});

test('saves a deadline typed over the suggested one, but no half edited one', async ({
  page,
  api,
}) => {
  const created = anEvent({ id: 'new', date: '2030-06-28', staged: true });
  api.eventAdministration.stubCreateEvent(respondWith => respondWith(201, { event: created }));
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: created }));
  stubLookups(api);
  const events = new EventsPage(page);
  await events.goto();
  await events.add.click();
  await events.dialog.date.fill('06/28/2030');
  await events.dialog.deadline.expectValue('06/28/2030 19:45');

  await test.step('does not save a half edited deadline', async () => {
    await events.dialog.deadline.removeLastPart();
    await events.dialog.save.click();

    await expect(events.dialog.locator).toContainText('Cannot be blank.');
    await events.dialog.deadline.expectValue('06/28/2030 19:MM');
    expect(api.eventAdministration.createEventRequests).toEqual([]);
  });

  await test.step('saves a deadline typed over it', async () => {
    await events.dialog.deadline.fill('07/15/2031 18:30');
    await events.dialog.deadline.expectValue('07/15/2031 18:30');
    await events.dialog.save.click();

    await expect(page).toHaveURL('/manage/events/new');
    expect(api.eventAdministration.createEventRequests.map(x => x.body)).toEqual([
      { date: '2030-06-28', registrationDeadline: '2031-07-15T16:30:00.000Z' },
    ]);
  });
});

test('sends a day picked in the calendar like a typed one', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2030-06-01T14:37:12.345'));
  const created = anEvent({ id: 'new', date: '2030-06-28', staged: true });
  api.eventAdministration.stubCreateEvent(respondWith => respondWith(201, { event: created }));
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: created }));
  stubLookups(api);
  const events = new EventsPage(page);
  await events.goto();

  await events.add.click();
  await events.dialog.date.pickDay(28);
  await events.dialog.deadline.expectValue('06/28/2030 19:45');
  await events.dialog.save.click();

  await expect(page).toHaveURL('/manage/events/new');
  expect(api.eventAdministration.createEventRequests.map(x => x.body)).toEqual([
    { date: '2030-06-28', registrationDeadline: '2030-06-28T17:45:00.000Z' },
  ]);
});
