import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideJigControls } from '@awdlab/jig/api/ng';
import { withDefaultIcons } from '@awdlab/jig/default-icons';
import { JigDialog } from '@awdlab/jig/dialog';
import { provideState } from '@ngrx/store';

import { EventTimeslotDialogComponent } from './event-timeslot-dialog.component';
import { anApiTimeslot, anEvent } from '../../../../testing/data';
import { stubDialogElement } from '../../../../testing/dialog';
import { setupState } from '../../../../testing/state';
import {
  addEventTimeslotAction,
  loadEventAction,
  updateEventTimeslotAction,
} from '../../../+state/events';
import { eventsFeature } from '../../../+state/events/events.feature';
import { mapsFeature } from '../../../+state/maps/maps.feature';
import { EventTimeslot, parseEventTimeslot } from '../../../models/parsed-models';
import { appTheme } from '../../../theme';
import { createTime } from '../../../utils/date.utils';

describe('EventTimeslotDialogComponent', () => {
  beforeAll(stubDialogElement);

  async function setup() {
    const { store } = setupState([
      provideState(eventsFeature),
      provideState(mapsFeature),
      provideJigControls(
        { theme: { preset: appTheme }, disableAnimations: true },
        withDefaultIcons()
      ),
    ]);
    const event = anEvent();
    // The reducer only starts to add a timeslot to an event it knows.
    store.dispatch(loadEventAction.success({ eventId: event.id }, event));
    const fixture = TestBed.createComponent(EventTimeslotDialogComponent);
    fixture.componentRef.setInput('event', event);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(By.directive(JigDialog))
      .componentInstance as JigDialog<unknown, never>;
    return {
      timeslot: event.timeslots[0],
      isOpen: () => dialog.open(),
      open: async (timeslot: EventTimeslot | null) => {
        fixture.componentInstance.open(timeslot);
        await fixture.whenStable();
      },
      close: async () => {
        dialog.open.set(false);
        await fixture.whenStable();
      },
      // A server that answers before the dialog was updated: it never sees the save running.
      add: async () => {
        const props = {
          eventId: event.id,
          time: createTime(19, 0),
          mapId: null,
          isFallbackAllowed: false,
        };
        store.dispatch(addEventTimeslotAction(props));
        store.dispatch(addEventTimeslotAction.starting(props));
        const added = parseEventTimeslot(anApiTimeslot({ id: 't2', time: '19:00' }));
        store.dispatch(addEventTimeslotAction.success(props, added));
        await fixture.whenStable();
      },
      update: async () => {
        const props = { eventId: event.id, timeslotId: 't1', changes: { mapId: null } };
        store.dispatch(updateEventTimeslotAction(props));
        store.dispatch(updateEventTimeslotAction.starting(props));
        store.dispatch(updateEventTimeslotAction.success(props, undefined));
        await fixture.whenStable();
      },
    };
  }

  it('closes after every save, however fast it is answered', async () => {
    const { timeslot, open, update, isOpen } = await setup();

    for (let i = 0; i < 2; i++) {
      await open(timeslot);
      expect(isOpen()).toBe(true);
      await update();
      expect(isOpen()).toBe(false);
    }
  });

  it('stays open when opened after an earlier save', async () => {
    const { timeslot, open, close, add, isOpen } = await setup();
    await open(null);
    await add();
    await open(timeslot);
    await close();

    await open(null);

    expect(isOpen()).toBe(true);
  });
});
