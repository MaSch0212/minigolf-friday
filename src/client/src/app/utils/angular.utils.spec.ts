import {
  InjectionToken,
  Injector,
  provideExperimentalZonelessChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { injectEx } from './angular.utils';

const TOKEN = new InjectionToken<string>('token');

describe('angular utils', () => {
  it('injectEx uses the current injection context', () => {
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: TOKEN, useValue: 'context' },
      ],
    });

    expect(TestBed.runInInjectionContext(() => injectEx(TOKEN))).toBe('context');
  });

  it('injectEx uses a given injector', () => {
    const injector = Injector.create({ providers: [{ provide: TOKEN, useValue: 'given' }] });

    expect(injectEx(TOKEN, { injector })).toBe('given');
  });
});
