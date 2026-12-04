import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideJigControls } from '@awdlab/jig/api/ng';
import { I18n } from '@awdlab/jig/i18n';

import { TranslateService } from './translate.service';
import { settle } from '../../testing/state';
import { appTheme } from '../theme';

describe('TranslateService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideJigControls({ theme: { preset: appTheme }, disableAnimations: true }),
      ],
    });
  });

  async function until(condition: () => boolean) {
    for (let i = 0; i < 100 && !condition(); i++) {
      TestBed.tick();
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

  it('switches jig and the date format with the app language', async () => {
    const service = TestBed.inject(TranslateService);
    const i18n = TestBed.inject(I18n);

    service.setLanguage('de');
    await until(() => i18n.language() === 'de');

    expect(i18n.language()).toBe('de');
    expect(service.dateFormat()).toBe('dd.MM.yyyy');

    service.setLanguage('en');
    await until(() => i18n.language() === 'en');

    expect(i18n.language()).toBe('en');
    expect(service.dateFormat()).toBe('MM/dd/yyyy');
  });

  it('names the languages', () => {
    const service = TestBed.inject(TranslateService);

    expect([service.getLangDisplay('en'), service.getLangDisplay('de')]).toEqual([
      'English',
      'Deutsch',
    ]);
  });
});
