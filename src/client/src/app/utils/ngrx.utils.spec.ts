import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createReducer, provideState, provideStore } from '@ngrx/store';

import { errorToastEffect, selectSignal } from './ngrx.utils';
import { ActionState, errorActionState, initialActionState } from '../+state/action-state';
import { ToastService } from '../services/toast.service';
import { TranslateService } from '../services/translate.service';

describe('ngrx utils', () => {
  const show = jest.fn();

  beforeEach(() => {
    show.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideStore(),
        provideState('test', createReducer({ value: 'stored' })),
        { provide: ToastService, useValue: { show } },
        {
          provide: TranslateService,
          useValue: { translations: { shared_tryAgainLater: () => 'Try again later.' } },
        },
      ],
    });
  });

  it('selectSignal selects from the store', () => {
    const value = TestBed.runInInjectionContext(() =>
      selectSignal((state: object) => (state as { test: { value: string } }).test.value)
    );

    expect(value()).toBe('stored');
  });

  it('errorToastEffect shows a toast when the action fails', () => {
    const actionState = signal<ActionState>(initialActionState);
    TestBed.runInInjectionContext(() => errorToastEffect(signal('Saving failed'), actionState));

    actionState.set(errorActionState(new Error()));
    TestBed.flushEffects();

    expect(show).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Saving failed',
        detail: 'Try again later.',
      })
    );
  });
});
