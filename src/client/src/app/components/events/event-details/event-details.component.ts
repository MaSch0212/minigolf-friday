import { CommonModule, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JigButton } from '@awdlab/jig/button';
import { JigButtonGroup } from '@awdlab/jig/button-group';
import { JigMessage } from '@awdlab/jig/message';
import { JigSpinner } from '@awdlab/jig/spinner';
import { JigTooltip } from '@awdlab/jig/tooltip';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { filter, map, timer } from 'rxjs';

import { ModifyExternalUriDialogComponent } from './modify-external-uri-dialog/modify-external-uri-dialog.component';
import { hasActionFailed, isActionBusy } from '../../../+state/action-state';
import {
  buildEventInstancesAction,
  removeEventAction,
  selectEvent,
  selectEventsActionState,
  startEventAction,
  updateEventAction,
} from '../../../+state/events';
import { keepEventLoaded } from '../../../+state/events/events.utils';
import { mapSelectors } from '../../../+state/maps';
import { keepMapsLoaded } from '../../../+state/maps/maps.utils';
import { keepUsersLoaded, userSelectors } from '../../../+state/users';
import { AuthService } from '../../../services/auth.service';
import { ConfirmService } from '../../../services/confirm.service';
import { TranslateService } from '../../../services/translate.service';
import { ifTruthy } from '../../../utils/common.utils';
import { compareTimes } from '../../../utils/date.utils';
import { errorToastEffect, selectSignal } from '../../../utils/ngrx.utils';
import { EventInstancesDialogComponent } from '../event-instances-dialog/event-instances-dialog.component';
import { EventTimeslotDialogComponent } from '../event-timeslot-dialog/event-timeslot-dialog.component';

@Component({
  selector: 'app-event-details',
  imports: [
    CommonModule,
    EventInstancesDialogComponent,
    EventTimeslotDialogComponent,
    JigButton,
    JigButtonGroup,
    JigMessage,
    JigSpinner,
    JigTooltip,
    ModifyExternalUriDialogComponent,
    RouterLink,
  ],
  templateUrl: './event-details.component.html',
  styleUrl: './event-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventDetailsComponent {
  private readonly _store = inject(Store);
  private readonly _router = inject(Router);
  private readonly _activatedRoute = inject(ActivatedRoute);
  private readonly _translateService = inject(TranslateService);
  private readonly _confirmService = inject(ConfirmService);
  private readonly _authService = inject(AuthService);

  protected readonly translations = this._translateService.translations;
  protected readonly locale = this._translateService.language;
  private readonly now = toSignal(timer(1000, 1000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });

  private readonly eventId = toSignal(this._activatedRoute.params.pipe(map(data => data['id'])));
  private readonly actionState = selectSignal(selectEventsActionState('loadOne'));
  private readonly startActionState = selectSignal(selectEventsActionState('start'));
  private readonly buildActionState = selectSignal(selectEventsActionState('buildInstances'));

  protected readonly isBusy = computed(() => isActionBusy(this.actionState()));
  protected readonly hasFailed = computed(() => hasActionFailed(this.actionState(), [404]));
  protected readonly isStartBusy = computed(() => isActionBusy(this.startActionState()));
  protected readonly isBuildBusy = computed(() => isActionBusy(this.buildActionState()));
  protected readonly event = selectSignal(computed(() => selectEvent(this.eventId())));
  protected readonly externalUri = computed(() => this.event()?.externalUri);
  // protected readonly externalUriLoaded = computed(() => )
  protected readonly timeslots = computed(() =>
    [...(this.event()?.timeslots ?? [])].sort((a, b) => compareTimes(a.time, b.time))
  );
  protected readonly playersAmount = computed(
    () => new Set(this.timeslots().flatMap(x => x.playerIds)).size
  );
  protected readonly maps = selectSignal(mapSelectors.selectEntities);
  protected readonly allUsers = selectSignal(userSelectors.selectEntities);
  protected readonly hasInstances = computed(() =>
    this.timeslots().some(x => x.instances.length > 0)
  );
  protected readonly allTimeslotsHaveMaps = computed(
    () =>
      !this.event()
        ?.timeslots.filter(x => x.instances.length > 0)
        .some(x => x.mapId === null || x.mapId === undefined)
  );

  // The built-in admin is no user, so the server cannot store it as the editor of the groups.
  protected readonly isBuiltInAdmin = computed(() => this._authService.user()?.id === 'admin');

  protected readonly canBuildInstances = computed(() =>
    ifTruthy(this.event(), event => event.registrationDeadline.getTime() < this.now(), false)
  );
  protected readonly canStart = computed(
    () => this.canBuildInstances() && this.event() && !this.event()?.startedAt
  );

  protected readonly canCommit = computed(() => {
    const event = this.event();
    return event && event.staged && event.timeslots && event.timeslots.length > 0;
  });

  protected readonly allowToStart = computed(
    () => this.hasInstances() && this.allTimeslotsHaveMaps()
  );

  constructor() {
    keepMapsLoaded();
    keepUsersLoaded();
    keepEventLoaded(this.eventId);

    errorToastEffect(this.translations.events_error_delete, selectEventsActionState('remove'));
    errorToastEffect(this.translations.events_error_start, this.startActionState);
    errorToastEffect(this.translations.events_error_buildGroups, this.buildActionState);

    const actions$ = inject(Actions);
    actions$
      .pipe(
        ofType(removeEventAction.success),
        filter(({ props }) => props.eventId === this.eventId()),
        takeUntilDestroyed()
      )
      .subscribe(() => this.navigateBack());
  }

  protected navigateBack() {
    this._router.navigate(['..'], { relativeTo: this._activatedRoute });
  }

  protected async deleteEvent() {
    const event = this.event();
    if (!event) return;

    const accepted = await this._confirmService.confirm({
      header: this.translations.events_deleteDialog_title(),
      message: this.translations.events_deleteDialog_text({
        date: formatDate(event.date, 'mediumDate', this.locale()),
      }),
      acceptLabel: this.translations.shared_delete(),
      danger: true,
      acceptIcon: 'i-[mdi--delete]',
      rejectLabel: this.translations.shared_cancel(),
    });
    if (!accepted) return;

    this._store.dispatch(
      removeEventAction({
        eventId: event.id,
      })
    );
  }

  protected async startEvent() {
    const event = this.event();
    if (!event) return;

    const accepted = await this._confirmService.confirm({
      header: this.translations.events_startDialog_title(),
      message: this.translations.events_startDialog_text({
        date: formatDate(event.date, 'mediumDate', this.locale()),
      }),
      acceptLabel: this.translations.shared_start(),
      success: true,
      acceptIcon: 'i-[mdi--play]',
      rejectLabel: this.translations.shared_cancel(),
    });
    if (!accepted) return;

    this._store.dispatch(
      startEventAction({
        eventId: event.id,
      })
    );
  }

  protected async commitEvent() {
    const event = this.event();
    if (!event) return;

    const accepted = await this._confirmService.confirm({
      header: this.translations.events_commitDialog_title(),
      message: this.translations.events_commitDialog_text({
        date: formatDate(event.date, 'mediumDate', this.locale()),
      }),
      acceptLabel: this.translations.shared_commit(),
      success: true,
      acceptIcon: 'i-[mdi--play]',
      rejectLabel: this.translations.shared_cancel(),
    });
    if (!accepted) return;

    this._store.dispatch(
      updateEventAction({
        eventId: event.id,
        commit: true,
      })
    );
  }

  protected updateExternalUri() {
    const event = this.event();
    if (!event) return;

    this._store.dispatch(
      updateEventAction({
        eventId: event.id,
        externalUri: this.externalUri() ?? undefined,
      })
    );
  }

  protected openExternalUri() {
    const url = this.externalUri();
    if (url) {
      window.location.href = url;
    }
  }

  protected buildInstances() {
    this._store.dispatch(buildEventInstancesAction({ eventId: this.eventId() }));
  }
}
