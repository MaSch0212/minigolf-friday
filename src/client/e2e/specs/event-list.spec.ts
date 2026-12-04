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

test('lists the events and marks staged ones', async ({ page }) => {
  const events = new EventsPage(page);

  await events.goto();

  await expect(events.rows).toHaveText(['Friday, June 21, 2030 - staged', 'Friday, June 14, 2030']);
});

test('creates an event with a suggested registration deadline', async ({ page, api }) => {
  const created = anEvent({ id: 'new', date: '2030-06-28', staged: true });
  api.eventAdministration.stubCreateEvent(respondWith => respondWith(201, { event: created }));
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: created }));
  stubLookups(api);
  const events = new EventsPage(page);
  await events.goto();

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
