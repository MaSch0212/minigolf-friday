import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { WellKnownService } from './well-known.service';
import { okResponse } from '../../testing/state';
import { WellKnownService as WellKnownApiService } from '../api/services';

describe('WellKnownService', () => {
  it('provides the well known configuration', async () => {
    const api = {
      getWellKnownConfiguration: jest.fn(async () => okResponse({ vapidPublicKey: 'key' })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: WellKnownApiService, useValue: api },
      ],
    });

    const config = await firstValueFrom(TestBed.inject(WellKnownService).wellKnown$);

    expect(config.vapidPublicKey).toBe('key');
  });
});
