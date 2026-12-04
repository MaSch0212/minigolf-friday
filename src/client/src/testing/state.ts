import {
  EnvironmentProviders,
  Provider,
  provideExperimentalZonelessChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideEffects } from '@ngrx/effects';
import { Action, ActionsSubject, Selector, Store, provideStore } from '@ngrx/store';
import { Subject } from 'rxjs';

import { RealtimeEventsService } from '../app/services/realtime-events.service';

export function fakeRealtime() {
  return {
    userChanged: new Subject<object>(),
    mapChanged: new Subject<object>(),
    eventChanged: new Subject<object>(),
    eventTimeslotChanged: new Subject<object>(),
    eventInstancesChanged: new Subject<object>(),
    eventInstancesEditorChanged: new Subject<object>(),
    eventPreconfigurationChanged: new Subject<object>(),
    playerEventChanged: new Subject<object>(),
    playerEventRegistrationChanged: new Subject<object>(),
    userSettingsChanged: new Subject<object>(),
    playerEventTimeslotRegistrationChanged: new Subject<object>(),
    onReconnected$: new Subject<void>(),
  };
}

export function okResponse<T>(body: T) {
  return { ok: true, status: 200, body };
}

/** Lets the promises of faked API calls and the resulting effects run. */
export function settle() {
  return new Promise<void>(resolve => setTimeout(resolve));
}

export function setupState(providers: (Provider | EnvironmentProviders)[]) {
  const realtime = fakeRealtime();
  TestBed.configureTestingModule({
    providers: [
      provideExperimentalZonelessChangeDetection(),
      provideStore(),
      provideEffects(),
      { provide: RealtimeEventsService, useValue: realtime },
      ...providers,
    ],
  });
  const store = TestBed.inject(Store);
  const actions: Action[] = [];
  TestBed.inject(ActionsSubject).subscribe(x => actions.push(x));
  return {
    store,
    realtime,
    actions,
    read: <T>(selector: Selector<object, T>) => store.selectSignal(selector)(),
  };
}
