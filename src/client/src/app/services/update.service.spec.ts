import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';

import { RealtimeEventsService } from './realtime-events.service';
import { UpdateService } from './update.service';

describe('UpdateService', () => {
  afterEach(() => jest.useRealTimers());

  function setup() {
    const swUpdate = {
      isEnabled: true,
      versionUpdates: new Subject<{ type: string }>(),
      unrecoverable: new Subject(),
      checkForUpdate: jest.fn(async () => false),
    };
    const realtime = { onReconnected$: new Subject<void>() };
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: SwUpdate, useValue: swUpdate },
        { provide: RealtimeEventsService, useValue: realtime },
      ],
    });
    return { swUpdate, realtime, service: TestBed.inject(UpdateService) };
  }

  it('reports when a new version is ready', () => {
    const { swUpdate, service } = setup();
    expect(service.newVersionAvailable()).toBe(false);

    swUpdate.versionUpdates.next({ type: 'VERSION_READY' });

    expect(service.newVersionAvailable()).toBe(true);
  });

  it('checks for an update after reconnecting', async () => {
    jest.useFakeTimers();
    const { swUpdate, realtime } = setup();

    realtime.onReconnected$.next();
    await jest.advanceTimersByTimeAsync(1000);

    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(1);
  });
});
