import { provideState } from '@ngrx/store';

import {
  loadPlayerEventAction,
  loadPlayerEventsAction,
  playerEventSelectors,
  resetPlayerEventsActionStateAction,
  selectPlayerEvent,
  selectPlayerEventTimeslot,
  selectPlayerEventsActionState,
  selectPlayerEventsContinuationToken,
  updateEventRegistrationAction,
} from '.';
import { eventTimeslotRegistrationChangedAction } from './actions/event-timeslot-registration-changed.action';
import { playerEventRemovedAction } from './actions/player-event-removed.action';
import { playerEventsFeature } from './player-events.feature';
import { aPlayerEvent, anApiTimeslot, anEvent } from '../../../testing/data';
import { setupState } from '../../../testing/state';
import { parseEventTimeslot } from '../../models/parsed-models';
import { createTime } from '../../utils/date.utils';
import {
  addEventAction,
  addEventTimeslotAction,
  removeEventAction,
  removeEventTimeslotAction,
  startEventAction,
  updateEventTimeslotAction,
} from '../events';

describe('player events reducer', () => {
  function setup() {
    const state = setupState([provideState(playerEventsFeature)]);
    state.store.dispatch(loadPlayerEventAction.success({ eventId: 'e1' }, aPlayerEvent()));
    return {
      ...state,
      event: () => state.read(selectPlayerEvent('e1')),
      timeslot: () => state.read(selectPlayerEventTimeslot('e1', 't1')),
    };
  }

  it('keeps loaded events with the continuation token', () => {
    const { store, read } = setup();

    store.dispatch(loadPlayerEventsAction({}));
    expect(read(selectPlayerEventsActionState('load')).state).toBe('starting');
    store.dispatch(
      loadPlayerEventsAction.success(
        {},
        { events: [aPlayerEvent({ id: 'e2', date: '2030-06-21' })], continuationToken: 'next' }
      )
    );

    expect(read(playerEventSelectors.selectIds)).toEqual(['e2', 'e1']);
    expect(read(selectPlayerEventsContinuationToken)).toBe('next');
    expect(read(selectPlayerEventsActionState('load')).state).toBe('success');
  });

  it('applies a registration with fallback', () => {
    const { store, read, timeslot } = setup();
    const props = { eventId: 'e1', timeslotId: 't1', isRegistered: true, fallbackTimeslotId: 't2' };

    store.dispatch(updateEventRegistrationAction(props));
    store.dispatch(updateEventRegistrationAction.success(props, undefined));

    expect(timeslot()).toMatchObject({ isRegistered: true, chosenFallbackTimeslotId: 't2' });
    expect(read(selectPlayerEventsActionState('register')).state).toBe('success');
  });

  it('removes an event', () => {
    const { store, event } = setup();

    store.dispatch(playerEventRemovedAction({ eventId: 'e1' }));

    expect(event()).toBeUndefined();
  });

  it('lists who registered, as pushed by the server', () => {
    const { store, event } = setup();
    const change = { eventId: 'e1', eventTimeslotId: 't1', userId: 'u2', userAlias: 'Bob' };

    store.dispatch(eventTimeslotRegistrationChangedAction({ ...change, isRegistered: true }));
    expect(event()?.playerEventRegistrations).toEqual([
      { userId: 'u2', userAlias: 'Bob', registeredTimeslotIds: ['t1'] },
    ]);

    store.dispatch(eventTimeslotRegistrationChangedAction({ ...change, isRegistered: false }));
    expect(event()?.playerEventRegistrations).toEqual([]);
  });

  it('follows changes made in event administration', () => {
    const { store, read, event } = setup();
    store.dispatch(loadPlayerEventsAction({}));

    const added = anEvent({ id: 'e2' });
    store.dispatch(addEventAction.success(added, added));
    expect(read(playerEventSelectors.selectIds)).toContain('e2');

    const timeslot = {
      eventId: 'e1',
      time: createTime(20, 0),
      mapId: null,
      isFallbackAllowed: false,
    };
    store.dispatch(
      addEventTimeslotAction.success(timeslot, parseEventTimeslot(anApiTimeslot({ id: 't3' })))
    );
    store.dispatch(
      updateEventTimeslotAction.success(
        { eventId: 'e1', timeslotId: 't3', changes: { isFallbackAllowed: true } },
        undefined
      )
    );
    expect(read(selectPlayerEventTimeslot('e1', 't3'))?.isFallbackAllowed).toBe(true);
    store.dispatch(
      removeEventTimeslotAction.success({ eventId: 'e1', timeslotId: 't3' }, undefined)
    );
    expect(event()?.timeslots.map(x => x.id)).toEqual(['t1', 't2']);

    store.dispatch(startEventAction.success({ eventId: 'e1' }, undefined));
    expect(event()?.isStarted).toBe(true);

    store.dispatch(removeEventAction.success({ eventId: 'e1' }, undefined));
    expect(event()).toBeUndefined();
  });

  it('resets an action state', () => {
    const { store, read } = setup();
    store.dispatch(loadPlayerEventsAction.success({}, { events: [], continuationToken: null }));

    store.dispatch(resetPlayerEventsActionStateAction({ scope: 'load' }));

    expect(read(selectPlayerEventsActionState('load')).state).toBe('none');
  });
});
