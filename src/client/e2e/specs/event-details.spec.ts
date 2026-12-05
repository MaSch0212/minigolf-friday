import { stubLookups } from '../fixtures/admin';
import { anEvent, aPlayerEvent, aTimeslot } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';
import { PlayerEventDetailsPage } from '../pages/player-event-details.page';

const staged = anEvent({ staged: true });

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  stubLookups(api);
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: staged }));
  api.eventAdministration.stubGetEvents(respondWith => respondWith(200, { events: [] }));
});

test('shows an event and adds timeslots only with a complete time', async ({ page, api }) => {
  api.eventAdministration.stubCreateEventTimeslot(respondWith =>
    respondWith(201, { timeslot: aTimeslot({ id: 'slot19', time: '19:00', mapId: 'windmill' }) })
  );
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await test.step('shows the event with its timeslots', async () => {
    await expect(details.info).toContainText('Jun 14, 2030');
    await expect(details.timeslots).toContainText('18:00');
    await expect(details.timeslots).toContainText('Castle');
  });

  await test.step('offers to build the groups once the deadline passes', async () => {
    // The page has been open for a while: the deadline is not only checked right after loading.
    await page.clock.fastForward('00:02');
    await expect(details.buildGroups.locator).toBeHidden();

    await page.clock.fastForward('07:00:01');

    await expect(details.buildGroups.locator).toBeVisible();
  });

  await test.step('adds a timeslot', async () => {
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

  await test.step('does not save an incomplete time', async () => {
    await details.addTimeslot.click();
    await details.timeslotDialog.time.fill('1');
    await details.timeslotDialog.save.click();

    await details.timeslotDialog.expectOpened(true);
    expect(api.eventAdministration.createEventTimeslotRequests).toHaveLength(1);
  });
});

test('changes and clears the map of a timeslot', async ({ page, api }) => {
  api.eventAdministration.stubUpdateEventTimeslot(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');
  const { map, clearMap, mapLabel } = details.timeslotDialog;
  await details.editTimeslot('18:00').click();

  await test.step('puts the button that clears the map in front of the chevron', async () => {
    // Everything below is measured, and a dialog that is not shown yet has no size.
    await details.timeslotDialog.expectOpened();
    await expect(clearMap).toBeVisible();
    // The label on the border has to stay in front of the field it overlaps.
    expect(
      await mapLabel.evaluate(label => {
        const box = label.getBoundingClientRect();
        return label.contains(document.elementFromPoint(box.x + 2, box.bottom - 4));
      })
    ).toBe(true);

    const clear = (await clearMap.boundingBox())!;
    const chevron = (await map.icon.boundingBox())!;
    expect(chevron.x - (clear.x + clear.width)).toBeGreaterThanOrEqual(4);
    expect(clear.x).toBeGreaterThan((await map.locator.boundingBox())!.x);
  });

  await test.step('keeps the clear button after the list of maps was open', async () => {
    await map.open();
    await map.clickItemByText('Windmill');

    await expect(map.listBox.locator).toBeHidden();
    await expect(clearMap).toBeVisible();
    const clear = (await clearMap.boundingBox())!;
    const chevron = (await map.icon.first().boundingBox())!;
    expect(chevron.x - (clear.x + clear.width)).toBeGreaterThanOrEqual(4);
  });

  await test.step('saves the other map', async () => {
    await details.timeslotDialog.save.click();

    await details.timeslotDialog.expectOpened(false);
    await expect(details.timeslots).toContainText('Windmill');
    const [request] = api.eventAdministration.updateEventTimeslotRequests;
    expect(request.params).toEqual({ timeslotId: 'slot18' });
    expect(request.body).toEqual({ mapId: 'windmill', isFallbackAllowed: true });
  });

  await test.step('saves a cleared map', async () => {
    await details.editTimeslot('18:00').click();
    await details.timeslotDialog.expectOpened();
    await clearMap.click();
    await expect(clearMap).toBeHidden();
    await details.timeslotDialog.save.click();

    await details.timeslotDialog.expectOpened(false);
    expect(api.eventAdministration.updateEventTimeslotRequests.at(-1)!.body).toEqual({
      mapId: null,
      isFallbackAllowed: true,
    });
  });
});

test('publishes a staged event and deletes it', async ({ page, api, realtime }) => {
  api.eventAdministration.stubUpdateEvent(respondWith => respondWith(200));
  api.eventAdministration.stubDeleteEvent(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await test.step('publishes the event after confirmation', async () => {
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

  await test.step('deletes the event after confirmation', async () => {
    await details.delete.click();
    await details.confirm.accept();

    await expect(page).toHaveURL('/manage/events');
    expect(api.eventAdministration.deleteEventRequests.map(x => x.params)).toEqual([
      { eventId: 'friday' },
    ]);
  });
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

test('offers admins to edit an event from within its card', async ({ page, api }) => {
  api.events.stubGetPlayerEvent(respondWith => respondWith(200, { event: aPlayerEvent() }));
  const details = new PlayerEventDetailsPage(page);

  await details.goto('friday');

  await expect(details.edit).toBeVisible();
  const card = (await details.info.boundingBox())!;
  const edit = (await details.edit.boundingBox())!;
  expect(edit.x).toBeGreaterThanOrEqual(card.x);
  expect(edit.x + edit.width).toBeLessThanOrEqual(card.x + card.width);
  expect(edit.y).toBeGreaterThanOrEqual(card.y);
  await details.edit.click();
  await expect(page).toHaveURL('/manage/events/friday');
});
