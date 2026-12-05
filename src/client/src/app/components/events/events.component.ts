import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JigButton } from '@awdlab/jig/button';
import { JigMessage } from '@awdlab/jig/message';
import { JigSpinner } from '@awdlab/jig/spinner';
import { JigTooltip } from '@awdlab/jig/tooltip';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';

import { CreateEventDialogComponent } from './create-event-dialog/create-event-dialog.component';
import { hasActionFailed, isActionBusy } from '../../+state/action-state';
import {
  addEventAction,
  eventSelectors,
  loadEventsAction,
  selectEventsActionState,
  selectEventsContinuationToken,
} from '../../+state/events';
import { keepEventsLoaded } from '../../+state/events/events.utils';
import { InViewDirective } from '../../directives/in-view.directive';
import { TranslateService } from '../../services/translate.service';
import { selectSignal } from '../../utils/ngrx.utils';

@Component({
  selector: 'app-events',
  imports: [
    CommonModule,
    CreateEventDialogComponent,
    InViewDirective,
    JigButton,
    JigMessage,
    JigSpinner,
    JigTooltip,
    RouterLink,
  ],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventsComponent {
  private readonly _store = inject(Store);
  private readonly _router = inject(Router);
  private readonly _activatedRoute = inject(ActivatedRoute);
  private readonly _translateService = inject(TranslateService);

  protected readonly translations = this._translateService.translations;
  protected readonly locale = this._translateService.language;

  private readonly actionState = selectSignal(selectEventsActionState('load'));
  protected readonly isBusy = computed(() => isActionBusy(this.actionState()));
  protected readonly hasFailed = computed(() => hasActionFailed(this.actionState()));
  protected readonly events = this._store.selectSignal(eventSelectors.selectAll);
  private readonly continuationToken = this._store.selectSignal(selectEventsContinuationToken);
  protected readonly canLoadMore = computed(
    () => this.continuationToken() !== null && !this.isBusy() && !this.hasFailed()
  );

  constructor() {
    keepEventsLoaded();

    const actions$ = inject(Actions);
    actions$
      .pipe(takeUntilDestroyed(), ofType(addEventAction.success))
      .subscribe(({ response }) =>
        this._router.navigate([response.id], { relativeTo: this._activatedRoute })
      );
  }

  protected loadNextPage(): void {
    this._store.dispatch(loadEventsAction({ next: true }));
  }

  protected retry(): void {
    this._store.dispatch(
      loadEventsAction(this.events().length > 0 ? { next: true } : { reload: true })
    );
  }
}
