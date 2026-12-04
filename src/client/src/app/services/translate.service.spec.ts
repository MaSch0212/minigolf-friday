import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TranslateService } from './translate.service';
import { settle } from '../../testing/state';

describe('TranslateService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] });
  });

  async function until(condition: () => boolean) {
    for (let i = 0; i < 100 && !condition(); i++) {
      TestBed.flushEffects();
      await settle();
    }
  }

  it.each([
    ['en', 'General'],
    ['de', 'Allgemein'],
  ])('loads the %s translations and persists the language', async (language, general) => {
    const service = TestBed.inject(TranslateService);

    service.setLanguage(language);
    await until(() => service.translate('settings_general_title') === general);

    expect(service.translations.settings_general_title()).toBe(general);
    expect(localStorage.getItem('minigolf-friday-manager-lang')).toBe(language);
  });

  it('names the languages', () => {
    const service = TestBed.inject(TranslateService);

    expect([service.getLangDisplay('en'), service.getLangDisplay('de')]).toEqual([
      'English',
      'Deutsch',
    ]);
  });
});
