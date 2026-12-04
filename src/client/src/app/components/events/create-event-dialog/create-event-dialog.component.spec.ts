import { ErrorHandler, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideJigControls } from '@awdlab/jig/api/ng';
import { withDefaultIcons } from '@awdlab/jig/default-icons';
import { provideMockStore } from '@ngrx/store/testing';

import { CreateEventDialogComponent } from './create-event-dialog.component';
import { appTheme } from '../../../theme';

describe('CreateEventDialogComponent', () => {
  it('renders closed without errors', async () => {
    const errors: unknown[] = [];
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideJigControls(
          { theme: { preset: appTheme }, disableAnimations: true },
          withDefaultIcons()
        ),
        provideMockStore({
          initialState: { events: { actionStates: { add: { state: 'none' } } } },
        }),
        { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
      ],
    });

    const fixture = TestBed.createComponent(CreateEventDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(errors).toEqual([]);
  });
});
