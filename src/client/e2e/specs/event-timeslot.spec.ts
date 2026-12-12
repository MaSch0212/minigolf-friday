import { stubLookups } from '../fixtures/admin';
import { aTimeslot, anEvent } from '../fixtures/data';
import { ISLAND_HEIGHT, simulateTopCutout } from '../fixtures/safe-area';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';
import { EventTimeslotPage } from '../pages/event-timeslot.page';

const event = anEvent({ staged: true, timeslots: [aTimeslot({ playerIds: ['bob'] })] });

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  stubLookups(api);
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event }));
});

test('opens a timeslot, changes its players and deletes it', async ({
  page,
  api,
  realtime,
  browserName,
}) => {
  api.events.stubPatchPlayerEventRegistrations(respondWith => respondWith(200));
  api.eventAdministration.stubDeleteEventTimeslot(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  const timeslot = new EventTimeslotPage(page);
  await details.goto('friday');

  await test.step('opens the timeslot from the event', async () => {
    await details.openTimeslot('18:00');

    await expect(page).toHaveURL('/manage/events/friday/timeslots/slot18');
    await expect(timeslot.registeredPlayers).toHaveText(['Bob']);
  });

  await test.step('adds and removes a registered player', async () => {
    if (browserName === 'chromium') await simulateTopCutout(page);
    const change = { eventId: 'friday', eventTimeslotId: 'slot18', userId: 'carol' };

    await timeslot.addRegisteredPlayer.click();
    await timeslot.registeredPlayerOptions.clickItemByText('Carol');
    const toast = timeslot.toasts.getToastByIndex();
    await toast.expectContent('Player has been added');
    if (browserName === 'chromium') {
      expect((await toast.locator.boundingBox())?.y).toBeGreaterThan(ISLAND_HEIGHT);
    }
    await realtime.send('playerEventTimeslotRegistrationChanged', {
      ...change,
      isRegistered: true,
    });
    await expect(timeslot.registeredPlayers).toHaveText(['Bob', 'Carol']);

    await timeslot.removeRegisteredPlayer('Carol').click();
    await timeslot.confirm.accept();
    await realtime.send('playerEventTimeslotRegistrationChanged', {
      ...change,
      isRegistered: false,
    });
    await expect(timeslot.registeredPlayers).toHaveText(['Bob']);

    await expect
      .poll(() => api.events.patchPlayerEventRegistrationsRequests.map(x => x.body))
      .toEqual([
        { userId: 'carol', timeslotId: 'slot18', isRegistered: true },
        { userId: 'carol', timeslotId: 'slot18', isRegistered: false },
      ]);
  });

  await test.step('deletes the timeslot after confirmation', async () => {
    await timeslot.delete.click();
    await timeslot.confirm.accept();

    await expect(page).toHaveURL('/manage/events/friday');
    expect(api.eventAdministration.deleteEventTimeslotRequests.map(x => x.params)).toEqual([
      { timeslotId: 'slot18' },
    ]);
  });
});

test('manages a preconfigured group', async ({ page, api }) => {
  const registered = anEvent({
    staged: true,
    timeslots: [aTimeslot({ playerIds: ['alice', 'bob', 'carol'] })],
  });
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: registered }));
  api.eventAdministration.stubCreatePreconfiguration(respondWith =>
    respondWith(201, { preconfiguration: { id: 'group', playerIds: [] } })
  );
  api.eventAdministration.stubAddPlayersToPreconfiguration(respondWith => respondWith(200));
  api.eventAdministration.stubRemovePlayersFromPreconfiguration(respondWith => respondWith(200));
  api.eventAdministration.stubDeletePreconfiguration(respondWith => respondWith(200));
  const timeslot = new EventTimeslotPage(page);
  await timeslot.goto('friday', 'slot18');
  const group = timeslot.preconfigurations.getPanelByIndex(0);
  const select = timeslot.preconfiguredPlayerSelect;

  await test.step('adds a group', async () => {
    await timeslot.addPreconfiguration.click();
    await group.expectHeaderText('0 Player(s)');
    // On a screen the page does not fit on, the groups must not be squeezed out of reach.
    const screen = page.viewportSize()!;
    await page.setViewportSize({ width: screen.width, height: 480 });
    await group.toggle();
    await page.setViewportSize(screen);
  });

  await test.step('forgets the filter of the player select once it closes', async () => {
    await select.open();
    await select.filter.children.input.fill('Car');
    await expect(select.listBox.item).toHaveText(['Carol']);
    await select.close();
    await select.open();

    await select.filter.children.input.expectValue('');
    await expect(select.listBox.item).toHaveText(['Alice', 'Bob', 'Carol']);
  });

  await test.step('adds a player to the group and removes them', async () => {
    await select.clickItemByText('Bob');
    await expect(timeslot.preconfiguredPlayers).toHaveText(['Bob']);
    await timeslot.removePreconfiguredPlayer.click();
    await group.expectHeaderText('0 Player(s)');
  });

  await test.step('deletes the group after confirmation', async () => {
    await timeslot.deletePreconfiguration.click();
    await timeslot.confirm.accept();

    await expect(timeslot.preconfigurations.panels).toHaveCount(0);
  });

  const stubs = api.eventAdministration;
  expect(stubs.createPreconfigurationRequests.map(x => x.params)).toEqual([
    { timeslotId: 'slot18' },
  ]);
  expect(stubs.addPlayersToPreconfigurationRequests.map(x => x.body)).toEqual([
    { playerIds: ['bob'] },
  ]);
  expect(stubs.removePlayersFromPreconfigurationRequests.map(x => x.body)).toEqual([
    { playerIds: ['bob'] },
  ]);
  expect(stubs.deletePreconfigurationRequests.map(x => x.params)).toEqual([
    { preconfigurationId: 'group' },
  ]);
});
