import { aMap, aUser } from './data';
import { ApiStubs } from '../../src/app/api/stubs';

export const users = [
  aUser(),
  aUser({ id: 'bob', alias: 'Bob', roles: ['player'] }),
  aUser({ id: 'carol', alias: 'Carol', roles: ['player'] }),
];

export const maps = [aMap(), aMap({ id: 'windmill', name: 'Windmill' })];

/** The lookups every event administration page makes. */
export function stubLookups(api: ApiStubs) {
  api.mapAdministration.stubGetMaps(respondWith => respondWith(200, { maps }));
  api.userAdministration.stubGetUsers(respondWith => respondWith(200, { users }));
}
