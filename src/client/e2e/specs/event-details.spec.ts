import { stubLookups } from '../fixtures/admin';
import { aTimeslot, anEvent } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';

const staged = anEvent({ staged: true });

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  stubLookups(api);
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: staged }));
  api.eventAdministration.stubGetEvents(respondWith => respondWith(200, { events: [] }));
});

test('shows an event with its timeslots', async ({ page }) => {
  const details = new EventDetailsPage(page);

  await details.goto('friday');

  await expect(details.info).toContainText('Jun 14, 2030');
  await expect(details.timeslots).toContainText('18:00');
  await expect(details.timeslots).toContainText('Castle');
});

test('adds a timeslot', async ({ page, api }) => {
  api.eventAdministration.stubCreateEventTimeslot(respondWith =>
    respondWith(201, { timeslot: aTimeslot({ id: 'slot19', time: '19:00', mapId: 'windmill' }) })
  );
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.addTimeslot.click();
  await details.timeslotDialog.time.fill('19:00');
  await details.timeslotDialog.map.open();
  await details.timeslotDialog.map.clickItemByText('Windmill');
  await details.timeslotDialog.fallbackAllowed.toggle();
  await details.timeslotDialog.save.click();

  await details.timeslotDialog.expectOpened(false);
  await expect(details.timeslots).toHaveCount(2);
  expect(api.eventAdministration.createEventTimeslotRequests.map(x => x.body)).toEqual([
    { time: '19:00', mapId: 'windmill', isFallbackAllowed: true },
  ]);
});

test('does not save an incomplete time', async ({ page, api }) => {
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.addTimeslot.click();
  await details.timeslotDialog.time.fill('1');
  await details.timeslotDialog.save.click();

  await details.timeslotDialog.expectOpened(true);
  expect(api.eventAdministration.createEventTimeslotRequests).toEqual([]);
});

test('edits a timeslot', async ({ page, api }) => {
  api.eventAdministration.stubUpdateEventTimeslot(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.editTimeslot('18:00').click();
  await details.timeslotDialog.map.open();
  await details.timeslotDialog.map.clickItemByText('Windmill');
  await details.timeslotDialog.save.click();

  await expect(details.timeslots).toContainText('Windmill');
  const [request] = api.eventAdministration.updateEventTimeslotRequests;
  expect(request.params).toEqual({ timeslotId: 'slot18' });
  expect(request.body).toEqual({ mapId: 'windmill', isFallbackAllowed: true });
});

test('publishes a staged event', async ({ page, api, realtime }) => {
  api.eventAdministration.stubUpdateEvent(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.commit.click();
  await details.confirm.accept();

  await expect
    .poll(() => api.eventAdministration.updateEventRequests.map(x => x.body))
    .toEqual([{ commit: true }]);
  // The server announces the change, and the app loads the published event.
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: anEvent() }));
  await realtime.send('eventChanged', { eventId: 'friday', changeType: 'updated' });
  await details.commit.expectVisible(false);
});

test('adds an external link and opens it', async ({ page, context, api }) => {
  api.eventAdministration.stubUpdateEvent(respondWith => respondWith(200));
  await context.route('https://example.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: 'external event' })
  );
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.editLink.click();
  await details.linkDialog.url.fill('https://example.com/event');
  await details.linkDialog.save.click();
  await details.linkDialog.expectOpened(false);
  await details.openLink.click();

  await expect(page).toHaveURL('https://example.com/event');
  expect(api.eventAdministration.updateEventRequests.map(x => x.body)).toEqual([
    { externalUri: 'https://example.com/event' },
  ]);
});

test('deletes an event after confirmation', async ({ page, api }) => {
  api.eventAdministration.stubDeleteEvent(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.delete.click();
  await details.confirm.accept();

  await expect(page).toHaveURL('/manage/events');
  expect(api.eventAdministration.deleteEventRequests.map(x => x.params)).toEqual([
    { eventId: 'friday' },
  ]);
});
