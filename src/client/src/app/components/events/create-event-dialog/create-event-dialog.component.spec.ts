import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideJigControls } from '@awdlab/jig/api/ng';
import { withDefaultIcons } from '@awdlab/jig/default-icons';
import { JigDialog } from '@awdlab/jig/dialog';
import { provideState } from '@ngrx/store';

import { CreateEventDialogComponent } from './create-event-dialog.component';
import { anEvent } from '../../../../testing/data';
import { stubDialogElement } from '../../../../testing/dialog';
import { setupState } from '../../../../testing/state';
import { addEventAction } from '../../../+state/events';
import { eventsFeature } from '../../../+state/events/events.feature';
import { appTheme } from '../../../theme';

describe('CreateEventDialogComponent', () => {
  beforeAll(stubDialogElement);

  async function setup() {
    const errors: unknown[] = [];
    const { store } = setupState([
      provideState(eventsFeature),
      provideJigControls(
        { theme: { preset: appTheme }, disableAnimations: true },
        withDefaultIcons()
      ),
      { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
    ]);
    const fixture = TestBed.createComponent(CreateEventDialogComponent);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(By.directive(JigDialog))
      .componentInstance as JigDialog<unknown, never>;
    return {
      errors,
      isOpen: () => dialog.open(),
      open: async () => {
        fixture.componentInstance.open();
        await fixture.whenStable();
      },
      // A server that answers before the dialog was updated: it never sees the save running.
      save: async () => {
        const props = { date: new Date(), registrationDeadline: new Date() };
        store.dispatch(addEventAction(props));
        store.dispatch(addEventAction.starting(props));
        store.dispatch(addEventAction.success(props, anEvent({ id: 'e2' })));
        await fixture.whenStable();
      },
    };
  }

  it('renders closed without errors', async () => {
    const { errors, isOpen } = await setup();

    expect(isOpen()).toBe(false);
    expect(errors).toEqual([]);
  });

  it('closes after every save, however fast it is answered', async () => {
    const { errors, open, save, isOpen } = await setup();

    for (let i = 0; i < 2; i++) {
      await open();
      expect(isOpen()).toBe(true);
      await save();
      expect(isOpen()).toBe(false);
    }
    expect(errors).toEqual([]);
  });
});
