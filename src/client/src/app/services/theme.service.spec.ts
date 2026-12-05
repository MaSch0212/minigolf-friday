import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ThemeService } from './theme.service';
import { TranslateService } from './translate.service';

describe('ThemeService', () => {
  let link: HTMLLinkElement;

  beforeEach(() => {
    localStorage.clear();
    link = document.createElement('link');
    link.id = 'app-theme';
    document.head.appendChild(link);
    // Stubbed, not assigned: spec files share a window, and what stays on it reaches the next one.
    vi.stubGlobal('matchMedia', () => ({ matches: false, addListener() {}, removeListener() {} }));
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: TranslateService,
          useValue: {
            translations: {
              settings_general_darkTheme: () => 'Dark',
              settings_general_lightTheme: () => 'Light',
            },
          },
        },
      ],
    });
  });
  afterEach(() => {
    link.remove();
    vi.unstubAllGlobals();
  });

  it('follows the system theme by default', () => {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(service.theme()).toBe('light');
    expect(link.href).toContain('light-theme.css');
    expect(service.getThemeDisplay(null)).toBe('Light');
  });

  it('applies and persists a chosen theme', () => {
    const service = TestBed.inject(ThemeService);

    service.setTheme('dark');
    TestBed.tick();

    expect(link.href).toContain('dark-theme.css');
    expect(document.body.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('minigolf-friday-manager-theme')).toBe('dark');
    expect(service.isTheme('dark')).toBe(true);
  });
});
