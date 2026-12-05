import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Action } from '@ngrx/store';

import {
  addEventAction,
  addEventPreconfigAction,
  addEventTimeslotAction,
  addPlayerToEventPreconfigurationAction,
  buildEventInstancesAction,
  eventSelectors,
  loadEventAction,
  loadEventsAction,
  removeEventAction,
  removeEventPreconfigAction,
  removeEventTimeslotAction,
  removePlayerFromPreconfigAction,
  selectEvent,
  selectEventTimeslot,
  setEditingEventInstancesAction,
  setEventInstancesAction,
  startEventAction,
  updateEventAction,
  updateEventTimeslotAction,
} from '.';
import { provideEventsState } from './events.feature';
import { keepEventLoaded, keepEventsLoaded } from './events.utils';
import { anApiEvent, anApiTimeslot, anEvent } from '../../../testing/data';
import { okResponse, settle, setupState } from '../../../testing/state';
import { EventAdministrationService } from '../../api/services';
import { AuthService } from '../../services/auth.service';
import { createTime } from '../../utils/date.utils';

describe('events effects', () => {
  function setup() {
    const ok = () => vi.fn().mockResolvedValue(okResponse(null));
    const api = {
      getEvents: vi
        .fn()
        .mockResolvedValue(okResponse({ events: [anApiEvent()], continuation: 'next' })),
      getEvent: vi.fn().mockResolvedValue(okResponse({ event: anApiEvent({ id: 'e2' }) })),
      createEvent: vi.fn().mockResolvedValue(okResponse({ event: anApiEvent({ id: 'e3' }) })),
      updateEvent: ok(),
      deleteEvent: ok(),
      startEvent: ok(),
      createEventTimeslot: vi
        .fn()
        .mockResolvedValue(okResponse({ timeslot: anApiTimeslot({ id: 't2', time: '19:30' }) })),
      updateEventTimeslot: ok(),
      deleteEventTimeslot: ok(),
      createPreconfiguration: vi
        .fn()
        .mockResolvedValue(okResponse({ preconfiguration: { id: 'p1', playerIds: [] } })),
      deletePreconfiguration: ok(),
      addPlayersToPreconfiguration: ok(),
      removePlayersFromPreconfiguration: ok(),
      buildEventInstances: vi.fn().mockResolvedValue(
        okResponse({
          instances: [
            { timeslotId: 't1', instances: [{ id: 'i1', groupCode: 'a', playerIds: [] }] },
          ],
        })
      ),
      putEventInstances: ok(),
      setEventInstancesEditing: ok(),
    };
    const state = setupState([
      { provide: EventAdministrationService, useValue: api },
      { provide: AuthService, useValue: { user: () => ({ id: 'me' }) } },
      provideEventsState(),
    ]);
    state.store.dispatch(loadEventAction.success({ eventId: 'e1' }, anEvent()));
    return {
      ...state,
      api,
      run: async (action: Action) => {
        state.store.dispatch(action);
        await settle();
      },
      event: () => state.read(selectEvent('e1')),
      timeslot: () => state.read(selectEventTimeslot('e1', 't1')),
    };
  }

  it('loads pages of events', async () => {
    const { read, api, run } = setup();

    await run(loadEventsAction({}));
    await run(loadEventsAction({ next: true }));
    await run(loadEventsAction({ reload: true }));

    expect(api.getEvents.mock.calls).toEqual([
      [{ continuation: undefined }],
      [{ continuation: 'next' }],
      [{ continuation: undefined }],
    ]);
    expect(read(eventSelectors.selectIds)).toEqual(['e1']);
  });

  it('loads one event', async () => {
    const { read, api, run } = setup();

    await run(loadEventAction({ eventId: 'e2' }));

    expect(api.getEvent).toHaveBeenCalledWith({ eventId: 'e2' });
    expect(read(selectEvent('e2'))?.date).toBeInstanceOf(Date);
  });

  it('creates an event', async () => {
    const { read, api, run } = setup();
    const date = new Date(2030, 5, 21);
    const registrationDeadline = new Date(2030, 5, 21, 17);

    await run(addEventAction({ date, registrationDeadline }));

    expect(api.createEvent).toHaveBeenCalledWith({
      body: { date: '2030-06-21', registrationDeadline: registrationDeadline.toISOString() },
    });
    expect(read(selectEvent('e3'))).not.toBeNull();
  });

  it('publishes, links, starts and deletes an event', async () => {
    const { api, run, event } = setup();

    await run(updateEventAction({ eventId: 'e1', commit: true }));
    expect(api.updateEvent).toHaveBeenLastCalledWith({
      eventId: 'e1',
      body: { commit: true, externalUri: undefined },
    });
    await run(updateEventAction({ eventId: 'e1', externalUri: 'https://example.com' }));
    expect(api.updateEvent).toHaveBeenLastCalledWith({
      eventId: 'e1',
      body: { commit: undefined, externalUri: 'https://example.com' },
    });

    await run(startEventAction({ eventId: 'e1' }));
    expect(api.startEvent).toHaveBeenCalledWith({ eventId: 'e1' });
    expect(event()?.startedAt).toBeInstanceOf(Date);

    await run(removeEventAction({ eventId: 'e1' }));
    expect(api.deleteEvent).toHaveBeenCalledWith({ eventId: 'e1' });
    expect(event()).toBeNull();
  });

  it('creates, updates and deletes a timeslot', async () => {
    const { api, run, event } = setup();

    await run(
      addEventTimeslotAction({
        eventId: 'e1',
        time: createTime(19, 30),
        mapId: 'm1',
        isFallbackAllowed: true,
      })
    );
    expect(api.createEventTimeslot).toHaveBeenCalledWith({
      eventId: 'e1',
      body: { time: '19:30', mapId: 'm1', isFallbackAllowed: true },
    });
    expect(event()?.timeslots.map(x => x.id)).toEqual(['t1', 't2']);

    await run(
      updateEventTimeslotAction({ eventId: 'e1', timeslotId: 't2', changes: { mapId: 'm2' } })
    );
    expect(api.updateEventTimeslot).toHaveBeenCalledWith({
      timeslotId: 't2',
      body: { mapId: 'm2' },
    });

    await run(removeEventTimeslotAction({ eventId: 'e1', timeslotId: 't2' }));
    expect(api.deleteEventTimeslot).toHaveBeenCalledWith({ timeslotId: 't2' });
    expect(event()?.timeslots.map(x => x.id)).toEqual(['t1']);
  });

  it('manages preconfigured groups', async () => {
    const { api, run, timeslot } = setup();
    const ids = { eventId: 'e1', timeslotId: 't1', preconfigId: 'p1' };
    const players = { preconfigurationId: 'p1', body: { playerIds: ['u1'] } };

    await run(addEventPreconfigAction({ eventId: 'e1', timeslotId: 't1' }));
    expect(api.createPreconfiguration).toHaveBeenCalledWith({ timeslotId: 't1' });

    await run(addPlayerToEventPreconfigurationAction({ ...ids, playerId: 'u1' }));
    expect(api.addPlayersToPreconfiguration).toHaveBeenCalledWith(players);

    await run(removePlayerFromPreconfigAction({ ...ids, playerId: 'u1' }));
    expect(api.removePlayersFromPreconfiguration).toHaveBeenCalledWith(players);

    await run(removeEventPreconfigAction(ids));
    expect(api.deletePreconfiguration).toHaveBeenCalledWith({ preconfigurationId: 'p1' });
    expect(timeslot()?.preconfigurations).toEqual([]);
  });

  it('builds, saves and locks instances', async () => {
    const { api, run, event, timeslot } = setup();

    await run(buildEventInstancesAction({ eventId: 'e1' }));
    expect(api.buildEventInstances).toHaveBeenCalledWith({ eventId: 'e1' });
    expect(timeslot()?.instances.map(x => x.id)).toEqual(['i1']);

    const instances = [{ timeslotId: 't1', instances: [] }];
    await run(setEventInstancesAction({ eventId: 'e1', instances }));
    expect(api.putEventInstances).toHaveBeenCalledWith({ eventId: 'e1', body: { instances } });

    await run(setEditingEventInstancesAction({ eventId: 'e1', isEditing: true }));
    expect(api.setEventInstancesEditing).toHaveBeenCalledWith({
      eventId: 'e1',
      body: { isEditing: true },
    });
    expect(event()?.userIdEditingInstances).toBe('me');
  });

  it.each([
    'eventChanged',
    'eventTimeslotChanged',
    'eventPreconfigurationChanged',
    'eventInstancesChanged',
  ] as const)('reloads the event on %s', async name => {
    const { realtime, api } = setup();
    const changeType = name === 'eventInstancesChanged' ? {} : { changeType: 'updated' };

    realtime[name].next({ eventId: 'e2', ...changeType });
    await settle();

    expect(api.getEvent).toHaveBeenCalledWith({ eventId: 'e2' });
  });

  it('removes an event the server reports as deleted', async () => {
    const { realtime, event } = setup();

    realtime.eventChanged.next({ eventId: 'e1', changeType: 'deleted' });
    await settle();

    expect(event()).toBeNull();
  });

  it('applies registrations and editor changes from the server', async () => {
    const { realtime, event, timeslot } = setup();

    realtime.playerEventTimeslotRegistrationChanged.next({
      eventId: 'e1',
      eventTimeslotId: 't1',
      userId: 'u1',
      isRegistered: true,
    });
    realtime.eventInstancesEditorChanged.next({ eventId: 'e1', userId: 'u2' });
    await settle();

    expect(timeslot()?.playerIds).toEqual(['u1']);
    expect(event()?.userIdEditingInstances).toBe('u2');
  });

  it('keeps events loaded across reconnects', async () => {
    const { realtime, api } = setup();
    TestBed.runInInjectionContext(() => {
      keepEventsLoaded();
      keepEventLoaded(signal('e2'));
    });
    TestBed.tick();
    await settle();
    api.getEvents.mockClear();
    api.getEvent.mockClear();

    realtime.onReconnected$.next();
    await settle();

    expect(api.getEvents).toHaveBeenCalledTimes(1);
    expect(api.getEvent).toHaveBeenCalledTimes(1);
  });
});
