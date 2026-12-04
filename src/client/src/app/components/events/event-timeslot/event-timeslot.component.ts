import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute } from '@angular/router';
import { JigAccordion, JigAccordionPanel } from '@awdlab/jig/accordion';
import { JigButton } from '@awdlab/jig/button';
import { JigInputField } from '@awdlab/jig/input-field';
import { JigMessage } from '@awdlab/jig/message';
import { JigSelect } from '@awdlab/jig/select';
import { JigSpinner } from '@awdlab/jig/spinner';
import { JigTooltip } from '@awdlab/jig/tooltip';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { map } from 'rxjs';

import { UserPickerComponent } from '../../+common/user-picker.component';
import { isActionBusy, hasActionFailed } from '../../../+state/action-state';
import {
  addPlayerToEventPreconfigurationAction,
  removeEventPreconfigAction,
  removeEventTimeslotAction,
  removePlayerFromPreconfigAction,
  selectEvent,
  selectEventTimeslot,
  selectEventsActionState,
} from '../../../+state/events';
import { addEventPreconfigAction } from '../../../+state/events/actions/add-event-preconfig.action';
import { keepEventLoaded } from '../../../+state/events/events.utils';
import { mapSelectors } from '../../../+state/maps';
import { keepMapsLoaded } from '../../../+state/maps/maps.utils';
import {
  keepUsersLoaded,
  loadUsersAction,
  selectUsersActionState,
  userSelectors,
} from '../../../+state/users';
import { EventsService } from '../../../api/services';
import { EventInstancePreconfiguration, User } from '../../../models/parsed-models';
import { ConfirmService } from '../../../services/confirm.service';
import { ToastService } from '../../../services/toast.service';
import { TranslateService } from '../../../services/translate.service';
import { ifTruthy, isNullish, notNullish } from '../../../utils/common.utils';
import { dateWithTime, timeToString } from '../../../utils/date.utils';
import { errorToastEffect, selectSignal } from '../../../utils/ngrx.utils';
import { EventTimeslotDialogComponent } from '../event-timeslot-dialog/event-timeslot-dialog.component';

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}
type EventPlayer = Partial<User> & { id: string };

@Component({
  selector: 'app-event-timeslot',
  imports: [
    CommonModule,
    EventTimeslotDialogComponent,
    JigAccordion,
    JigAccordionPanel,
    JigButton,
    JigInputField,
    JigMessage,
    JigSelect,
    JigSpinner,
    JigTooltip,
    UserPickerComponent,
  ],
  templateUrl: './event-timeslot.component.html',
  styleUrl: './event-timeslot.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventTimeslotComponent {
  private readonly _store = inject(Store);
  private readonly _router = inject(Router);
  private readonly _activatedRoute = inject(ActivatedRoute);
  private readonly _translateService = inject(TranslateService);
  private readonly _confirmService = inject(ConfirmService);
  private readonly _eventService = inject(EventsService);
  private readonly _toastService = inject(ToastService);

  protected readonly translations = this._translateService.translations;
  protected readonly locale = this._translateService.language;

  private readonly eventId = toSignal(
    this._activatedRoute.params.pipe(map(data => asString(data['eventId'])))
  );
  private readonly timeslotId = toSignal(
    this._activatedRoute.params.pipe(map(data => asString(data['timeslotId'])))
  );
  private readonly actionState = selectSignal(selectEventsActionState('loadOne'));
  private readonly loadUsersActionState = selectSignal(selectUsersActionState('load'));
  private readonly addPreconfigActionState = selectSignal(selectEventsActionState('addPreconfig'));
  private readonly addPlayerToPreconfigActionState = selectSignal(
    selectEventsActionState('addPlayerToPreconfig')
  );

  protected readonly isBusy = computed(() => isActionBusy(this.actionState()));
  protected readonly hasFailed = computed(() => hasActionFailed(this.actionState(), [404]));
  protected readonly isUsersBusy = computed(() => isActionBusy(this.loadUsersActionState()));
  protected readonly hasUsersFailed = computed(() => hasActionFailed(this.loadUsersActionState()));
  protected readonly isAddPreconfigBusy = computed(() =>
    isActionBusy(this.addPreconfigActionState())
  );
  protected readonly isAddPlayerToPreconfigBusy = computed(() =>
    isActionBusy(this.addPlayerToPreconfigActionState())
  );

  protected readonly event = selectSignal(computed(() => selectEvent(this.eventId())));
  protected readonly timeslot = selectSignal(
    computed(() => selectEventTimeslot(this.eventId(), this.timeslotId()))
  );
  protected readonly maps = selectSignal(mapSelectors.selectEntities);
  protected readonly allUsers = selectSignal(userSelectors.selectEntities);
  protected readonly players = computed(() =>
    ifTruthy(
      this.timeslot(),
      timeslot =>
        timeslot.playerIds
          .map<EventPlayer>(x => this.allUsers()[x] ?? { id: x })
          .sort((a, b) => (a?.alias ?? '').localeCompare(b?.alias ?? '')),
      []
    )
  );
  protected readonly preconfigPlayerItems = computed(() =>
    this.preconfigPlayerOptions().map(x => ({ label: x.alias ?? '', value: x.id }))
  );
  protected readonly availablePlayers = computed(() =>
    Object.values(this.allUsers())
      .filter(notNullish)
      .filter(u => !this.players().some(p => p.id === u.id))
  );
  protected readonly preconfigPlayerOptions = computed(() =>
    this.players().filter(
      x => !this.timeslot()?.preconfigurations.some(p => p.playerIds.includes(x.id))
    )
  );
  protected readonly dateTime = computed(() => {
    const event = this.event();
    const timeslot = this.timeslot();
    return event && timeslot ? dateWithTime(event.date, timeslot.time) : null;
  });

  constructor() {
    const actions$ = inject(Actions);

    keepMapsLoaded();
    keepUsersLoaded();
    keepEventLoaded(this.eventId);

    errorToastEffect(
      this.translations.events_error_addPlayerToPreconfig,
      this.addPlayerToPreconfigActionState
    );

    errorToastEffect(
      this.translations.events_error_deletePreconfig,
      selectEventsActionState('removePreconfig')
    );

    errorToastEffect(
      this.translations.events_error_removePlayerFromPreconfig,
      selectEventsActionState('removePlayerFromPreconfig')
    );

    const removeTimeslotActionState = selectSignal(selectEventsActionState('removeTimeslot'));
    errorToastEffect(this.translations.events_error_deleteTimeslot, removeTimeslotActionState);

    actions$
      .pipe(takeUntilDestroyed(), ofType(removeEventTimeslotAction.success))
      .subscribe(() => this.navigateBack());
  }

  protected navigateBack() {
    this._router.navigate(this.event() ? ['../..'] : ['../../..'], {
      relativeTo: this._activatedRoute,
    });
  }

  protected reloadUsers() {
    if (hasActionFailed(this.loadUsersActionState())) {
      this._store.dispatch(loadUsersAction({ reload: true }));
    }
  }

  protected async addPlayer(userId: string) {
    const eventId = this.eventId();
    const timeslotId = this.timeslotId();

    if (isNullish(eventId) || isNullish(timeslotId)) return;

    const response = await this._eventService.patchPlayerEventRegistrations({
      eventId,
      body: { userId: userId, timeslotId: timeslotId, isRegistered: true },
    });
    if (response.ok) {
      this._toastService.show({
        severity: 'success',
        summary: this.translations.events_timeslot_playerAdded(),
        life: 2000,
      });
    } else {
      this._toastService.show({
        severity: 'error',
        summary: this.translations.events_timeslot_error_playerAdded(),
        life: 2000,
      });
    }
  }

  protected async removeUser(user: EventPlayer) {
    const eventId = this.eventId();
    const timeslotId = this.timeslotId();

    if (isNullish(eventId) || isNullish(timeslotId)) return;

    const accepted = await this._confirmService.confirm({
      header: this.translations.events_timeslot_playerRemoveDialog_header(user),
      message: this.translations.events_timeslot_playerRemoveDialog_message(),
      acceptLabel: this.translations.shared_delete(),
      danger: true,
      acceptIcon: 'i-[mdi--delete]',
      rejectLabel: this.translations.shared_cancel(),
    });
    if (!accepted) return;

    const response = await this._eventService.patchPlayerEventRegistrations({
      eventId,
      body: { userId: user.id, timeslotId: timeslotId, isRegistered: false },
    });
    if (response.ok) {
      this._toastService.show({
        severity: 'success',
        summary: this.translations.events_timeslot_playerRemoveDialog_playerRemoved(),
        life: 2000,
      });
    } else {
      this._toastService.show({
        severity: 'error',
        summary: this.translations.events_timeslot_playerRemoveDialog_error_playerRemoved(),
        life: 2000,
      });
    }
  }

  protected addPreconfig() {
    const eventId = this.eventId();
    const timeslotId = this.timeslotId();
    if (isNullish(eventId) || isNullish(timeslotId)) return;

    this._store.dispatch(addEventPreconfigAction({ eventId, timeslotId }));
  }

  protected async removePreconfig(preconfig: EventInstancePreconfiguration) {
    const eventId = this.eventId();
    const timeslotId = this.timeslotId();
    if (isNullish(eventId) || isNullish(timeslotId)) return;

    const accepted = await this._confirmService.confirm({
      header: this.translations.events_deletePreconfigDialog_title(),
      message: this.translations.events_deletePreconfigDialog_text(preconfig),
      acceptLabel: this.translations.shared_delete(),
      danger: true,
      acceptIcon: 'i-[mdi--delete]',
      rejectLabel: this.translations.shared_cancel(),
    });
    if (!accepted) return;

    this._store.dispatch(
      removeEventPreconfigAction({ eventId, timeslotId, preconfigId: preconfig.id })
    );
  }

  protected addPlayerToPreconfig(preconfigId: string, userId: string) {
    const eventId = this.eventId();
    const timeslotId = this.timeslotId();
    if (isNullish(eventId) || isNullish(timeslotId)) return;

    this._store.dispatch(
      addPlayerToEventPreconfigurationAction({
        eventId,
        timeslotId,
        preconfigId,
        playerId: userId,
      })
    );
  }

  protected pickPreconfigPlayer(
    preconfigId: string,
    userId: string | null,
    select: { value: { set(value: null): void } }
  ) {
    if (userId === null) return;
    this.addPlayerToPreconfig(preconfigId, userId);
    select.value.set(null);
  }

  protected removePlayerFromPreconfig(preconfigId: string, userId: string) {
    const eventId = this.eventId();
    const timeslotId = this.timeslotId();
    if (isNullish(eventId) || isNullish(timeslotId)) return;

    this._store.dispatch(
      removePlayerFromPreconfigAction({
        eventId,
        timeslotId,
        preconfigId,
        playerId: userId,
      })
    );
  }

  protected async deleteTimeslot() {
    const eventId = this.eventId();
    const timeslot = this.timeslot();
    if (isNullish(eventId) || isNullish(timeslot)) return;

    const accepted = await this._confirmService.confirm({
      header: this.translations.events_deleteTimeslotDialog_title(),
      message: this.translations.events_deleteTimeslotDialog_text({
        time: timeToString(timeslot.time, 'minutes'),
      }),
      acceptLabel: this.translations.shared_delete(),
      danger: true,
      acceptIcon: 'i-[mdi--delete]',
      rejectLabel: this.translations.shared_cancel(),
    });
    if (!accepted) return;

    this._store.dispatch(removeEventTimeslotAction({ eventId, timeslotId: timeslot.id }));
  }
}
