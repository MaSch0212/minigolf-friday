import { Page } from '@playwright/test';

import { stubLookups } from '../fixtures/admin';
import { aTimeslot, anEvent } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';
import { ApiStubs } from '../../src/app/api/stubs';

const players = ['alice', 'bob', 'carol'];
const groups = [
  { id: 'first', groupCode: 'abc', playerIds: ['alice', 'bob'] },
  { id: 'second', groupCode: 'def', playerIds: ['carol'] },
];
const closed = (timeslots = [aTimeslot({ playerIds: players })]) =>
  anEvent({ registrationDeadline: '2030-06-14T09:00:00+02:00', timeslots });
const built = closed([aTimeslot({ playerIds: players, instances: groups })]);

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  stubLookups(api);
  api.eventAdministration.stubSetEventInstancesEditing(respondWith => respondWith(200));
});

test('builds the groups', async ({ page, api }) => {
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: closed() }));
  api.eventAdministration.stubBuildEventInstances(respondWith =>
    respondWith(200, {
      isPersisted: true,
      instances: [{ timeslotId: 'slot18', instances: groups }],
    })
  );
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.buildGroups.click();

  await expect(details.groups).toHaveCount(2);
  await expect(details.groups.first()).toContainText('abc');
  await expect(details.groups.first()).toContainText('Bob');
  expect(api.eventAdministration.buildEventInstancesRequests).toHaveLength(1);
});

test('moves, removes and adds players of groups', async ({ page, api }) => {
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: built }));
  api.eventAdministration.stubPutEventInstances(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');
  const dialog = details.groupsDialog;

  await details.editGroups.click();
  await dialog.group('abc').editPlayer('Bob').click();
  await dialog.moveOptions.clickItemByText('def');
  await expect(dialog.group('def').players).toHaveText(['Carol', 'Bob']);
  await dialog.group('def').editPlayer('Carol').click();
  await dialog.moveOptions.clickItemByText('Remove');
  await dialog.group('abc').addPlayer.click();
  await dialog.addOptions.clickItemByText('Carol');
  await dialog.save.click();

  await dialog.expectOpened(false);
  expect(api.eventAdministration.putEventInstancesRequests.map(x => x.body)).toEqual([
    {
      instances: [
        {
          timeslotId: 'slot18',
          instances: [
            { id: 'first', groupCode: 'abc', playerIds: ['alice', 'carol'] },
            { id: 'second', groupCode: 'def', playerIds: ['bob'] },
          ],
        },
      ],
    },
  ]);
  await expect
    .poll(() => api.eventAdministration.setEventInstancesEditingRequests.map(x => x.body))
    .toEqual([{ isEditing: true }, { isEditing: false }]);
});

async function openMoveOptionsOfSecondTimeslot(page: Page, api: ApiStubs) {
  const twoSlots = closed([
    aTimeslot({ playerIds: players, instances: groups }),
    aTimeslot({
      id: 'slot20',
      time: '20:00',
      playerIds: players,
      instances: [
        { id: 'third', groupCode: 'ghi', playerIds: ['alice'] },
        { id: 'fourth', groupCode: 'jkl', playerIds: ['bob'] },
      ],
    }),
  ]);
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: twoSlots }));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.editGroups.click();
  await details.groupsDialog.group('ghi').editPlayer('Alice').click();

  return details.groupsDialog.moveOptions.item;
}

// Known bug, not fixed here: the move options are always built from the first timeslot. The
// first test pins what happens today, so that the expected failure cannot hide other breakage.
test('offers the groups of the first timeslot when moving a player of the second', async ({
  page,
  api,
}) => {
  const options = await openMoveOptionsOfSecondTimeslot(page, api);

  await expect(options).toHaveText(['abc', 'def', 'Remove'], { ignoreCase: true });
});

test('[known bug] offers the groups of the same timeslot when moving a player', async ({
  page,
  api,
}) => {
  test.fail(true, 'Known bug: move options are always built from the first timeslot.');

  const options = await openMoveOptionsOfSecondTimeslot(page, api);

  await expect(options).toHaveText(['jkl', 'Remove'], { ignoreCase: true });
});

test('starts the event', async ({ page, api }) => {
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: built }));
  api.eventAdministration.stubStartEvent(respondWith => respondWith(200));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await details.start.click();
  await details.confirm.accept();

  await details.start.expectVisible(false);
  expect(api.eventAdministration.startEventRequests.map(x => x.params)).toEqual([
    { eventId: 'friday' },
  ]);
});
