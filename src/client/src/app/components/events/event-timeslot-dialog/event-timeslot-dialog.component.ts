import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { transformToJigItems } from '@awdlab/jig/api';
import { JigButton } from '@awdlab/jig/button';
import { JigDialog } from '@awdlab/jig/dialog';
import { JigInputField } from '@awdlab/jig/input-field';
import { JigMaskInput } from '@awdlab/jig/mask-input';
import { JigMessage } from '@awdlab/jig/message';
import { JigSelect } from '@awdlab/jig/select';
import { JigSwitch } from '@awdlab/jig/switch';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';

import { hasActionFailed, isActionBusy } from '../../../+state/action-state';
import {
  addEventTimeslotAction,
  selectEventsActionState,
  updateEventTimeslotAction,
} from '../../../+state/events';
import { mapSelectors } from '../../../+state/maps';
import { keepMapsLoaded } from '../../../+state/maps/maps.utils';
import { ClearableSelectDirective } from '../../../directives/clearable-select.directive';
import { ErrorTextDirective } from '../../../directives/error-text.directive';
import { Event, EventTimeslot } from '../../../models/parsed-models';
import { TranslateService } from '../../../services/translate.service';
import { compareTimes, getTimeFromDate, parseTime, timeToString } from '../../../utils/date.utils';
import { selectSignal } from '../../../utils/ngrx.utils';

@Component({
  selector: 'app-event-timeslot-dialog',
  imports: [
    ClearableSelectDirective,
    ErrorTextDirective,
    JigButton,
    JigDialog,
    JigInputField,
    JigMaskInput,
    JigMessage,
    JigSelect,
    JigSwitch,
    ReactiveFormsModule,
  ],
  templateUrl: './event-timeslot-dialog.component.html',
  styleUrl: './event-timeslot-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventTimeslotDialogComponent {
  private readonly _store = inject(Store);
  private readonly _formBuilder = inject(FormBuilder);
  private readonly _injector = inject(Injector);

  public readonly event = input.required<Event>();
  /** The timeslot `open` edits when it is not given one; without any, a new one is created. */
  public readonly timeslot = input<EventTimeslot | null>(null);

  protected readonly translations = inject(TranslateService).translations;

  protected readonly editedTimeslot = signal<EventTimeslot | null>(null);
  protected readonly actionState = selectSignal(
    computed(() =>
      selectEventsActionState(this.editedTimeslot() ? 'updateTimeslot' : 'addTimeslot')
    )
  );
  protected readonly hasFailed = computed(() => hasActionFailed(this.actionState()));
  protected readonly isBusy = computed(() => isActionBusy(this.actionState()));
  protected readonly visible = signal(false);
  protected readonly maps = this._store.selectSignal(mapSelectors.selectAll);
  protected readonly mapItems = computed(() =>
    transformToJigItems(this.maps(), { label: 'name', value: 'id' })
  );

  protected readonly form = this._formBuilder.group({
    /** `HH:mm` */
    time: this._formBuilder.control<string | null>(null, [
      Validators.required,
      this.getTimeValidator(),
    ]),
    mapId: this._formBuilder.control<string | null>(null),
    isFallbackAllowed: this._formBuilder.control<boolean>(false, { nonNullable: true }),
  });

  constructor() {
    // The action and not its state: a save that is answered before the dialog is updated leaves
    // the state at the success of the one before.
    inject(Actions)
      .pipe(
        ofType(addEventTimeslotAction.success, updateEventTimeslotAction.success),
        takeUntilDestroyed()
      )
      .subscribe(() => this.visible.set(false));

    effect(() => {
      if (!this.visible()) {
        this.form.reset();
        this.form.controls.mapId.markAsPristine();
        this.form.controls.time.enable();
      }

      const timeslot = untracked(() => this.editedTimeslot());
      if (this.visible() && timeslot) {
        untracked(() =>
          this.form.setValue({
            time: timeToString(timeslot.time, 'minutes'),
            mapId: timeslot.mapId ?? null,
            isFallbackAllowed: timeslot.isFallbackAllowed,
          })
        );
        this.form.controls.time.disable();
      }
    });

    effect(() => {
      this.event();
      this.form.controls.time.updateValueAndValidity();
    });
  }

  public open(timeslot: EventTimeslot | null = this.timeslot()) {
    this.editedTimeslot.set(timeslot);
    keepMapsLoaded({ injector: this._injector, enabled: this.visible });

    this.visible.set(true);
  }

  protected submit() {
    if (!this.form.valid) {
      this.form.markAllAsTouched();
      return;
    }

    const event = this.event();
    if (!event) {
      throw new Error('Event is required');
    }

    const { time, mapId, isFallbackAllowed } = this.form.value;
    const timeslot = this.editedTimeslot();

    if (timeslot) {
      this._store.dispatch(
        updateEventTimeslotAction({
          eventId: event.id,
          timeslotId: timeslot.id,
          changes: {
            mapId: mapId ?? null,
            isFallbackAllowed: !!isFallbackAllowed,
          },
        })
      );
    } else {
      const parsedTime = time ? parseTime(time) : null;
      if (!parsedTime) return;
      this._store.dispatch(
        addEventTimeslotAction({
          eventId: event.id,
          time: parsedTime,
          mapId: mapId ?? null,
          isFallbackAllowed: !!isFallbackAllowed,
        })
      );
    }
  }

  private getTimeValidator(): ValidatorFn {
    return control => {
      let event: Event;
      try {
        event = this.event();
      } catch {
        return null;
      }

      const time = control.value ? parseTime(control.value) : null;
      if (!time) return null;

      if (
        event.timeslots.some(
          t =>
            timeToString(t.time, 'minutes') === timeToString(time, 'minutes') &&
            t.id !== this.editedTimeslot()?.id
        )
      ) {
        return { duplicateTimeslot: true };
      }

      if (compareTimes(getTimeFromDate(event.registrationDeadline), time) > 0) {
        return { afterRegistrationDeadline: true };
      }

      return null;
    };
  }
}
