import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { JigButton } from '@awdlab/jig/button';
import { JigMessage } from '@awdlab/jig/message';
import { JigSpinner } from '@awdlab/jig/spinner';
import { JigTooltip } from '@awdlab/jig/tooltip';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { map, timer } from 'rxjs';

import { hasActionFailed, isActionBusy } from '../../+state/action-state';
import { playerEventSelectors, selectPlayerEventsActionState } from '../../+state/player-events';
import { keepPlayerEventsLoaded } from '../../+state/player-events/player-events.utils';
import { PlayerEvent } from '../../models/parsed-models';
import { AuthService } from '../../services/auth.service';
import { TranslateService } from '../../services/translate.service';
import { areArraysEqual } from '../../utils/array.utils';
import { selectSignal } from '../../utils/ngrx.utils';

const dayMillis = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-player-events',
  imports: [CommonModule, RouterLink, JigButton, JigMessage, JigSpinner, JigTooltip],
  templateUrl: './player-events.component.html',
  styleUrl: './player-events.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayerEventsComponent {
  private readonly _translateService = inject(TranslateService);
  private readonly _router = inject(Router);

  protected readonly translations = this._translateService.translations;
  protected readonly locale = this._translateService.language;
  protected readonly user = inject(AuthService).user;

  private readonly events = selectSignal(playerEventSelectors.selectAll);
  private readonly now = toSignal(timer(60000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });
  private readonly loadActionState = selectSignal(selectPlayerEventsActionState('load'));

  protected readonly hasEvents = computed(() => this.events().length > 0);
  protected readonly currentEvents = computed(
    () => this.events().filter(event => event.date.getTime() + dayMillis > this.now()),
    { equal: areArraysEqual }
  );
  protected readonly pastEvents = computed(
    () => this.events().filter(event => event.date.getTime() + dayMillis <= this.now()),
    { equal: areArraysEqual }
  );
  protected readonly isLoading = computed(() => isActionBusy(this.loadActionState()));
  protected readonly hasLoadFailed = computed(() => hasActionFailed(this.loadActionState()));

  constructor() {
    keepPlayerEventsLoaded();
  }

  protected editEvent(eventId: string) {
    this._router.navigate(['/manage', 'events', eventId]);
  }

  protected getRegisteredTimeslotsCount(event: PlayerEvent) {
    return event.timeslots.reduce(
      (count, timeslot) => (timeslot.isRegistered ? count + 1 : count),
      0
    );
  }
}
