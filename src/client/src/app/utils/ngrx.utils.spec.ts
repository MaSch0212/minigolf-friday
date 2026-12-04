import { provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createReducer, provideState, provideStore } from '@ngrx/store';
import { MessageService } from 'primeng/api';

import { errorToastEffect, selectSignal } from './ngrx.utils';
import { ActionState, errorActionState, initialActionState } from '../+state/action-state';
import { TranslateService } from '../services/translate.service';

describe('ngrx utils', () => {
  const add = jest.fn();

  beforeEach(() => {
    add.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideStore(),
        provideState('test', createReducer({ value: 'stored' })),
        { provide: MessageService, useValue: { add } },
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

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Saving failed',
        detail: 'Try again later.',
      })
    );
  });
});
