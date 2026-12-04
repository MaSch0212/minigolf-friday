import { computed, provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { chainSignals, ensureSignalValue } from './signal.utils';

describe('signal utils', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] })
  );

  it('chainSignals returns the last signal of the chain', () => {
    const source = signal(2);

    const result = chainSignals(source, s => computed(() => s() * 10));
    source.set(3);

    expect(result()).toBe(30);
  });

  it('ensureSignalValue resolves once the signal has a value', async () => {
    const source = signal<string | null>(null);
    const result = TestBed.runInInjectionContext(() => ensureSignalValue(source));

    source.set('ready');
    TestBed.flushEffects();

    await expect(result).resolves.toBe('ready');
  });
});
