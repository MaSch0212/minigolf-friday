import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { JigButton } from '@awdlab/jig/button';
import { JigDialog } from '@awdlab/jig/dialog';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';

import { isActionBusy } from '../../../+state/action-state';
import { addEventAction, selectEventsActionState } from '../../../+state/events';
import { TranslateService } from '../../../services/translate.service';
import { EventFormComponent } from '../event-form/event-form.component';

@Component({
  selector: 'app-create-event-dialog',
  imports: [EventFormComponent, JigButton, JigDialog],
  templateUrl: './create-event-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateEventDialogComponent {
  private readonly _store = inject(Store);

  protected readonly translations = inject(TranslateService).translations;

  protected readonly actionState = this._store.selectSignal(selectEventsActionState('add'));
  protected readonly isBusy = computed(() => isActionBusy(this.actionState()));
  protected readonly visible = signal(false);

  // Effects run before the view exists the first time, so the form can still be missing.
  private readonly _form = viewChild<EventFormComponent>('form');

  constructor() {
    // The action and not its state: a save that is answered before the dialog is updated leaves
    // the state at the success of the one before.
    inject(Actions)
      .pipe(ofType(addEventAction.success), takeUntilDestroyed())
      .subscribe(() => this.visible.set(false));

    effect(() => {
      if (!this.visible()) {
        this._form()?.reset();
      }
    });
  }

  public open() {
    this.visible.set(true);
  }

  protected onSubmit(data: { date: Date; registrationDeadline: Date }) {
    this._store.dispatch(addEventAction(data));
  }
}
