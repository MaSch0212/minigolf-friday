import {
  ApiEvent,
  ApiEventTimeslot,
  ApiMinigolfMap,
  ApiPlayerEvent,
  ApiPlayerEventTimeslot,
  ApiUser,
  ApiUserSettings,
} from '../../src/app/api/models';

/** The moment every test runs at: a Friday, before the registration deadline of `anEvent`. */
export const NOW = new Date('2030-06-14T10:00:00+02:00');

export function aUser(overrides: Partial<ApiUser> = {}): ApiUser {
  return {
    id: 'alice',
    alias: 'Alice',
    roles: ['player', 'admin'],
    playerPreferences: { avoid: [], prefer: [] },
    ...overrides,
  };
}

export function aMap(overrides: Partial<ApiMinigolfMap> = {}): ApiMinigolfMap {
  return { id: 'castle', name: 'Castle', ...overrides };
}

export function aSettings(overrides: Partial<ApiUserSettings> = {}): ApiUserSettings {
  return {
    enableNotifications: true,
    notifyOnEventPublish: true,
    notifyOnEventStart: true,
    notifyOnEventUpdated: true,
    notifyOnTimeslotStart: true,
    secondsToNotifyBeforeTimeslotStart: 600,
    ...overrides,
  };
}

export function aTimeslot(overrides: Partial<ApiEventTimeslot> = {}): ApiEventTimeslot {
  return {
    id: 'slot18',
    time: '18:00',
    mapId: 'castle',
    isFallbackAllowed: true,
    preconfigurations: [],
    playerIds: [],
    instances: [],
    ...overrides,
  };
}

export function anEvent(overrides: Partial<ApiEvent> = {}): ApiEvent {
  return {
    id: 'friday',
    date: '2030-06-14',
    registrationDeadline: '2030-06-14T17:00:00+02:00',
    timeslots: [aTimeslot()],
    staged: false,
    ...overrides,
  };
}

export function aPlayerTimeslot(
  overrides: Partial<ApiPlayerEventTimeslot> = {}
): ApiPlayerEventTimeslot {
  return {
    id: 'slot18',
    time: '18:00',
    isFallbackAllowed: true,
    isRegistered: false,
    ...overrides,
  };
}

export function aPlayerEvent(overrides: Partial<ApiPlayerEvent> = {}): ApiPlayerEvent {
  return {
    id: 'friday',
    date: '2030-06-14',
    registrationDeadline: '2030-06-14T17:00:00+02:00',
    isStarted: false,
    timeslots: [
      aPlayerTimeslot(),
      aPlayerTimeslot({ id: 'slot19', time: '19:00', isFallbackAllowed: false }),
    ],
    ...overrides,
  };
}
