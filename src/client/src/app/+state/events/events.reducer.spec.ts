import { provideState } from '@ngrx/store';

import {
  addEventAction,
  addEventPreconfigAction,
  addEventTimeslotAction,
  addPlayerToEventPreconfigurationAction,
  buildEventInstancesAction,
  eventSelectors,
  eventTimeslotRegistrationChangedAction,
  loadEventAction,
  loadEventsAction,
  removeEventAction,
  removeEventPreconfigAction,
  removeEventTimeslotAction,
  removePlayerFromPreconfigAction,
  resetEventsActionStateAction,
  selectEvent,
  selectEventEditor,
  selectEventTimeslot,
  selectEventsActionState,
  selectEventsContinuationToken,
  setEditingEventInstancesAction,
  setEventInstancesAction,
  startEventAction,
  updateEventAction,
  updateEventTimeslotAction,
} from '.';
import { eventsFeature } from './events.feature';
import { EventsFeatureState } from './events.state';
import { anApiTimeslot, anEvent } from '../../../testing/data';
import { setupState } from '../../../testing/state';
import { parseEventTimeslot } from '../../models/parsed-models';
import { createTime } from '../../utils/date.utils';

describe('events reducer', () => {
  function setup() {
    const state = setupState([provideState(eventsFeature)]);
    state.store.dispatch(loadEventAction.success({ eventId: 'e1' }, anEvent()));
    return {
      ...state,
      event: () => state.read(selectEvent('e1')),
      timeslot: () => state.read(selectEventTimeslot('e1', 't1')),
      actionState: (name: keyof EventsFeatureState['actionStates']) =>
        state.read(selectEventsActionState(name)).state,
    };
  }

  it('keeps loaded events newest first with the continuation token', () => {
    const { store, read, actionState } = setup();

    store.dispatch(loadEventsAction({}));
    expect(actionState('load')).toBe('starting');
    store.dispatch(
      loadEventsAction.success(
        {},
        { events: [anEvent({ id: 'e2', date: '2030-06-21' })], continuationToken: 'next' }
      )
    );

    expect(read(eventSelectors.selectIds)).toEqual(['e2', 'e1']);
    expect(read(selectEventsContinuationToken)).toBe('next');
    expect(actionState('load')).toBe('success');
  });

  it('replaces the events on reload', () => {
    const { store, read } = setup();

    store.dispatch(
      loadEventsAction.success({ reload: true }, { events: [], continuationToken: null })
    );

    expect(read(eventSelectors.selectAll)).toEqual([]);
  });

  it('adds and removes an event', () => {
    const { store, read, actionState } = setup();
    const added = anEvent({ id: 'e2' });

    store.dispatch(addEventAction(added));
    store.dispatch(addEventAction.success(added, added));
    expect(read(eventSelectors.selectIds)).toContain('e2');
    expect(actionState('add')).toBe('success');

    store.dispatch(removeEventAction({ eventId: 'e2' }));
    store.dispatch(removeEventAction.success({ eventId: 'e2' }, undefined));
    expect(read(selectEvent('e2'))).toBeNull();
    expect(actionState('remove')).toBe('success');
  });

  it('adds, updates and removes a timeslot', () => {
    const { store, event, timeslot, actionState } = setup();
    const props = { eventId: 'e1', time: createTime(19, 0), mapId: null, isFallbackAllowed: false };

    store.dispatch(addEventTimeslotAction(props));
    store.dispatch(
      addEventTimeslotAction.success(props, parseEventTimeslot(anApiTimeslot({ id: 't2' })))
    );
    expect(event()?.timeslots.map(x => x.id)).toEqual(['t1', 't2']);
    expect(actionState('addTimeslot')).toBe('success');

    const update = {
      eventId: 'e1',
      timeslotId: 't1',
      changes: { mapId: 'm2', isFallbackAllowed: true },
    };
    store.dispatch(updateEventTimeslotAction(update));
    store.dispatch(updateEventTimeslotAction.success(update, undefined));
    expect(timeslot()).toMatchObject({ mapId: 'm2', isFallbackAllowed: true });
    expect(actionState('updateTimeslot')).toBe('success');

    const remove = { eventId: 'e1', timeslotId: 't2' };
    store.dispatch(removeEventTimeslotAction(remove));
    store.dispatch(removeEventTimeslotAction.success(remove, undefined));
    expect(event()?.timeslots.map(x => x.id)).toEqual(['t1']);
    expect(actionState('removeTimeslot')).toBe('success');
  });

  it('manages preconfigured groups and their players', () => {
    const { store, timeslot, actionState } = setup();
    const slot = { eventId: 'e1', timeslotId: 't1' };
    const preconfig = { ...slot, preconfigId: 'p1' };

    store.dispatch(addEventPreconfigAction(slot));
    store.dispatch(addEventPreconfigAction.success(slot, { id: 'p1', playerIds: [] }));
    expect(actionState('addPreconfig')).toBe('success');

    const player = { ...preconfig, playerId: 'u1' };
    store.dispatch(addPlayerToEventPreconfigurationAction(player));
    store.dispatch(addPlayerToEventPreconfigurationAction.success(player, undefined));
    expect(timeslot()?.preconfigurations).toEqual([{ id: 'p1', playerIds: ['u1'] }]);
    expect(actionState('addPlayerToPreconfig')).toBe('success');

    store.dispatch(removePlayerFromPreconfigAction(player));
    store.dispatch(removePlayerFromPreconfigAction.success(player, undefined));
    expect(timeslot()?.preconfigurations).toEqual([{ id: 'p1', playerIds: [] }]);
    expect(actionState('removePlayerFromPreconfig')).toBe('success');

    store.dispatch(removeEventPreconfigAction(preconfig));
    store.dispatch(removeEventPreconfigAction.success(preconfig, undefined));
    expect(timeslot()?.preconfigurations).toEqual([]);
    expect(actionState('removePreconfig')).toBe('success');
  });

  it('applies built and edited instances', () => {
    const { store, timeslot, actionState } = setup();
    const built = [{ id: 'i1', groupCode: 'abc', playerIds: ['u1'] }];

    store.dispatch(buildEventInstancesAction({ eventId: 'e1' }));
    store.dispatch(buildEventInstancesAction.success({ eventId: 'e1' }, { t1: built }));
    expect(timeslot()?.instances).toEqual(built);
    expect(actionState('buildInstances')).toBe('success');

    const edited = { eventId: 'e1', instances: [{ timeslotId: 't1', instances: [] }] };
    store.dispatch(setEventInstancesAction(edited));
    store.dispatch(setEventInstancesAction.success(edited, undefined));
    expect(timeslot()?.instances).toEqual([]);
    expect(actionState('setInstances')).toBe('success');
  });

  it('remembers who edits the instances', () => {
    const { store, read, actionState } = setup();
    const props = { eventId: 'e1', isEditing: true };

    store.dispatch(setEditingEventInstancesAction(props));
    store.dispatch(setEditingEventInstancesAction.success(props, { userIdEditingInstances: 'u1' }));

    expect(read(selectEventEditor('e1'))).toBe('u1');
    expect(actionState('setInstancesEditing')).toBe('success');
  });

  it('marks a started event', () => {
    const { store, event, actionState } = setup();

    store.dispatch(startEventAction({ eventId: 'e1' }));
    store.dispatch(startEventAction.success({ eventId: 'e1' }, undefined));

    expect(event()?.startedAt).toBeInstanceOf(Date);
    expect(actionState('start')).toBe('success');
  });

  it('stores the external link', () => {
    const { store, event, actionState } = setup();
    const props = { eventId: 'e1', externalUri: 'https://example.com' };

    store.dispatch(updateEventAction(props));
    store.dispatch(updateEventAction.success(props, undefined));

    expect(event()?.externalUri).toBe('https://example.com');
    expect(actionState('update')).toBe('success');
  });

  // Known bugs, not fixed here: after an update the reducer sets `staged` to the `commit` flag,
  // and drops whichever of `staged` and `externalUri` the update did not mention. The realtime
  // reload that follows corrects it in the running app.
  it('mixes up the staged flag and the link after an update today', () => {
    const { store, event } = setup();
    const link = { eventId: 'e1', externalUri: 'https://example.com' };

    store.dispatch(updateEventAction.success(link, undefined));
    expect(event()?.staged).toBeUndefined();

    store.dispatch(updateEventAction.success({ eventId: 'e1', commit: true }, undefined));
    expect(event()?.staged).toBe(true);
    expect(event()?.externalUri).toBeUndefined();
  });

  it.failing('[known bug] keeps a staged event staged when only the link changes', () => {
    const { store, event } = setup();

    store.dispatch(
      updateEventAction.success({ eventId: 'e1', externalUri: 'https://example.com' }, undefined)
    );

    expect(event()?.staged).toBe(true);
  });

  it.failing('[known bug] keeps the link when the event is published', () => {
    const { store, event } = setup();
    store.dispatch(
      updateEventAction.success({ eventId: 'e1', externalUri: 'https://example.com' }, undefined)
    );

    store.dispatch(updateEventAction.success({ eventId: 'e1', commit: true }, undefined));

    expect(event()?.externalUri).toBe('https://example.com');
  });

  it.failing('[known bug] marks a published event as no longer staged', () => {
    const { store, event } = setup();

    store.dispatch(updateEventAction.success({ eventId: 'e1', commit: true }, undefined));

    expect(event()?.staged).toBeFalsy();
  });

  it('applies timeslot registrations from the server', () => {
    const { store, timeslot } = setup();
    const change = { eventId: 'e1', eventTimeslotId: 't1', userId: 'u1', userAlias: 'Alice' };

    store.dispatch(eventTimeslotRegistrationChangedAction({ ...change, isRegistered: true }));
    expect(timeslot()?.playerIds).toEqual(['u1']);

    store.dispatch(eventTimeslotRegistrationChangedAction({ ...change, isRegistered: false }));
    expect(timeslot()?.playerIds).toEqual([]);
  });

  it('resets an action state', () => {
    const { store, actionState } = setup();
    store.dispatch(loadEventsAction.success({}, { events: [], continuationToken: null }));

    store.dispatch(resetEventsActionStateAction({ scope: 'load' }));

    expect(actionState('load')).toBe('none');
  });
});
