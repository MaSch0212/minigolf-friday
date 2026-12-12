import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideJigControls } from '@awdlab/jig/api/ng';
import { withDefaultIcons } from '@awdlab/jig/default-icons';

import { DateFieldComponent } from './date-field.component';
import { TranslateService } from '../../services/translate.service';
import { appTheme } from '../../theme';

describe('DateFieldComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  // An iPad in its default mode says it is a Mac, so only the missing hover gives it away.
  it.each([
    { hover: false, button: true },
    { hover: true, button: false },
  ])('offers its own picker button without hover: $hover', async ({ hover, button }) => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(any-hover: hover)' && hover,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideJigControls(
          { theme: { preset: appTheme }, disableAnimations: true },
          withDefaultIcons()
        ),
        {
          provide: TranslateService,
          useValue: { translations: {}, dateFormat: () => 'dd.MM.yyyy' },
        },
      ],
    });
    const fixture = TestBed.createComponent(DateFieldComponent);
    fixture.componentRef.setInput('control', new FormControl<Date | null>(null));
    fixture.componentRef.setInput('label', 'Date');
    fixture.componentRef.setInput('testId', 'date');

    fixture.detectChanges();
    await fixture.whenStable();

    expect(!!fixture.nativeElement.querySelector('[data-testid="date-picker"]')).toBe(button);
  });
});
