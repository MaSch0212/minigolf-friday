import { ApiEvent, ApiEventTimeslot, ApiPlayerEvent } from '../app/api/models';
import {
  MinigolfMap,
  User,
  UserSettings,
  parseEvent,
  parsePlayerEvent,
} from '../app/models/parsed-models';

export function aUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u1',
    alias: 'Alice',
    roles: ['player'],
    playerPreferences: { avoid: [], prefer: [] },
    ...overrides,
  };
}

export function aMap(overrides: Partial<MinigolfMap> = {}): MinigolfMap {
  return { id: 'm1', name: 'Castle', ...overrides };
}

export function aSettings(overrides: Partial<UserSettings> = {}): UserSettings {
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

export function anApiTimeslot(overrides: Partial<ApiEventTimeslot> = {}): ApiEventTimeslot {
  return {
    id: 't1',
    time: '18:00',
    mapId: 'm1',
    isFallbackAllowed: false,
    preconfigurations: [],
    playerIds: [],
    instances: [],
    ...overrides,
  };
}

export function anApiEvent(overrides: Partial<ApiEvent> = {}): ApiEvent {
  return {
    id: 'e1',
    date: '2030-06-14',
    registrationDeadline: '2030-06-14T16:00:00Z',
    timeslots: [anApiTimeslot()],
    staged: true,
    ...overrides,
  };
}

export function anEvent(overrides: Partial<ApiEvent> = {}) {
  return parseEvent(anApiEvent(overrides));
}

export function anApiPlayerEvent(overrides: Partial<ApiPlayerEvent> = {}): ApiPlayerEvent {
  return {
    id: 'e1',
    date: '2030-06-14',
    registrationDeadline: '2030-06-14T16:00:00Z',
    isStarted: false,
    timeslots: [
      { id: 't1', time: '18:00', isFallbackAllowed: true, isRegistered: false },
      { id: 't2', time: '19:00', isFallbackAllowed: false, isRegistered: false },
    ],
    ...overrides,
  };
}

export function aPlayerEvent(overrides: Partial<ApiPlayerEvent> = {}) {
  return parsePlayerEvent(anApiPlayerEvent(overrides));
}
