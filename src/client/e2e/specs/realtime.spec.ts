import { aMap, aPlayerEvent } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { MapsPage } from '../pages/maps.page';
import { PlayerEventDetailsPage } from '../pages/player-event-details.page';

test('shows a map someone else added', async ({ page, api, realtime, signIn }) => {
  await signIn();
  api.mapAdministration.stubGetMaps(respondWith => respondWith(200, { maps: [aMap()] }));
  api.mapAdministration.stubGetMap(respondWith =>
    respondWith(200, { map: aMap({ id: 'loop', name: 'Loop' }) })
  );
  const maps = new MapsPage(page);
  await maps.goto();
  await expect(maps.rows).toHaveText(['Castle']);

  await realtime.send('mapChanged', { mapId: 'loop', changeType: 'created' });

  await expect(maps.rows).toHaveText(['Castle', 'Loop']);
});

test('shows who else registers for an open event', async ({ page, api, realtime, signIn }) => {
  await signIn({ roles: ['player'] });
  api.events.stubGetPlayerEvent(respondWith => respondWith(200, { event: aPlayerEvent() }));
  const details = new PlayerEventDetailsPage(page);
  await details.goto('friday');
  await expect(details.info).toBeVisible();

  await realtime.send('playerEventTimeslotRegistrationChanged', {
    eventId: 'friday',
    eventTimeslotId: 'slot18',
    userId: 'bob',
    userAlias: 'Bob',
    isRegistered: true,
  });

  await expect(details.registeredPlayers).toHaveText(['Bob']);
});
