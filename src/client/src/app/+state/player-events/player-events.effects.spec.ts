import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Action } from '@ngrx/store';

import {
  loadPlayerEventAction,
  loadPlayerEventsAction,
  playerEventSelectors,
  selectPlayerEvent,
  updateEventRegistrationAction,
} from '.';
import { providePlayerEventsState } from './player-events.feature';
import { keepPlayerEventLoaded, keepPlayerEventsLoaded } from './player-events.utils';
import { aPlayerEvent, anApiPlayerEvent } from '../../../testing/data';
import { okResponse, settle, setupState } from '../../../testing/state';
import { EventsService } from '../../api/services';

describe('player events effects', () => {
  function setup() {
    const api = {
      getPlayerEvents: jest
        .fn()
        .mockResolvedValue(okResponse({ events: [anApiPlayerEvent()], continuation: 'next' })),
      getPlayerEvent: jest
        .fn()
        .mockResolvedValue(okResponse({ event: anApiPlayerEvent({ id: 'e2' }) })),
      updatePlayerEventRegistrations: jest.fn().mockResolvedValue(okResponse(null)),
    };
    const state = setupState([
      { provide: EventsService, useValue: api },
      providePlayerEventsState(),
    ]);
    return {
      ...state,
      api,
      run: async (action: Action) => {
        state.store.dispatch(action);
        await settle();
      },
    };
  }

  it('loads pages of events', async () => {
    const { read, api, run } = setup();

    await run(loadPlayerEventsAction({}));
    await run(loadPlayerEventsAction({ reload: true }));

    expect(api.getPlayerEvents).toHaveBeenNthCalledWith(1, { continuation: undefined });
    expect(api.getPlayerEvents).toHaveBeenNthCalledWith(2, { continuation: 'next' });
    expect(read(playerEventSelectors.selectIds)).toEqual(['e1']);
  });

  it('loads one event', async () => {
    const { read, api, run } = setup();

    await run(loadPlayerEventAction({ eventId: 'e2' }));

    expect(api.getPlayerEvent).toHaveBeenCalledWith({ eventId: 'e2' });
    expect(read(selectPlayerEvent('e2'))?.date).toBeInstanceOf(Date);
  });

  it('sends all registrations when one changes', async () => {
    const { store, api, run } = setup();
    store.dispatch(loadPlayerEventAction.success({ eventId: 'e1' }, aPlayerEvent()));

    await run(
      updateEventRegistrationAction({ eventId: 'e1', timeslotId: 't2', isRegistered: true })
    );
    await run(
      updateEventRegistrationAction({
        eventId: 'e1',
        timeslotId: 't1',
        isRegistered: true,
        fallbackTimeslotId: 't2',
      })
    );

    expect(api.updatePlayerEventRegistrations).toHaveBeenLastCalledWith({
      eventId: 'e1',
      body: {
        timeslotRegistrations: [
          { timeslotId: 't2', fallbackTimeslotId: undefined },
          { timeslotId: 't1', fallbackTimeslotId: 't2' },
        ],
      },
    });
  });

  it('follows realtime changes', async () => {
    const { read, realtime, api } = setup();

    realtime.playerEventChanged.next({ eventId: 'e2', changeType: 'created' });
    await settle();
    realtime.playerEventRegistrationChanged.next({ eventId: 'e2' });
    await settle();
    expect(api.getPlayerEvent).toHaveBeenCalledTimes(2);

    realtime.playerEventTimeslotRegistrationChanged.next({
      eventId: 'e2',
      eventTimeslotId: 't1',
      userId: 'u2',
      userAlias: 'Bob',
      isRegistered: true,
    });
    await settle();
    expect(read(selectPlayerEvent('e2'))?.playerEventRegistrations?.[0].userAlias).toBe('Bob');

    realtime.playerEventChanged.next({ eventId: 'e2', changeType: 'deleted' });
    await settle();
    expect(read(selectPlayerEvent('e2'))).toBeUndefined();
  });

  it('keeps events loaded across reconnects', async () => {
    const { realtime, api } = setup();
    TestBed.runInInjectionContext(() => {
      keepPlayerEventsLoaded();
      keepPlayerEventLoaded(signal('e2'));
    });
    TestBed.flushEffects();
    await settle();
    api.getPlayerEvents.mockClear();
    api.getPlayerEvent.mockClear();

    realtime.onReconnected$.next();
    await settle();

    expect(api.getPlayerEvents).toHaveBeenCalledTimes(1);
    expect(api.getPlayerEvent).toHaveBeenCalledTimes(1);
  });
});
