import { stubLookups } from '../fixtures/admin';
import { aTimeslot, anEvent } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { EventDetailsPage } from '../pages/event-details.page';

const groups = [{ id: 'first', groupCode: 'abc', playerIds: ['alice'] }];
const built = anEvent({
  registrationDeadline: '2030-06-14T09:00:00+02:00',
  timeslots: [aTimeslot({ playerIds: ['alice'], instances: groups })],
});

test('tells the built-in admin that it cannot edit groups', async ({ page, api, signIn }) => {
  await signIn({ id: 'admin', roles: ['admin'] });
  stubLookups(api);
  api.eventAdministration.stubGetEvent(respondWith => respondWith(200, { event: built }));
  const details = new EventDetailsPage(page);
  await details.goto('friday');

  await expect(details.builtInAdminHint).toContainText('built-in admin cannot edit groups');
  await details.editGroups.expectDisabled();
});
