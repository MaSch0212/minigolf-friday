import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { JigMessage } from '@awdlab/jig/message';

import { DateFieldComponent } from '../../+common/date-field.component';
import { ActionState, hasActionFailed } from '../../../+state/action-state';
import { TranslateService } from '../../../services/translate.service';

@Component({
  selector: 'app-event-form',
  imports: [DateFieldComponent, JigMessage, ReactiveFormsModule],
  templateUrl: './event-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventFormComponent {
  private readonly _formBuilder = inject(FormBuilder);
  protected readonly translations = inject(TranslateService).translations;

  public readonly actionState = input.required<ActionState>();
  public readonly value = input<{ date: Date; registrationDeadline: Date }>();

  protected readonly hasFailed = computed(() => hasActionFailed(this.actionState()));

  @Output()
  public readonly submitted = new EventEmitter<{ date: Date; registrationDeadline: Date }>();

  protected readonly form = this._formBuilder.group({
    date: this._formBuilder.control<Date | null>(null, Validators.required),
    registrationDeadline: this._formBuilder.control<Date | null>(null, Validators.required),
  });

  constructor() {
    effect(() => {
      const value = this.value();
      if (value) {
        this.form.setValue(value);
      }
    });

    this.form.controls.date.valueChanges.pipe(takeUntilDestroyed()).subscribe(date => {
      if (date !== null && this.form.controls.registrationDeadline.value === null) {
        const deadline = new Date(date.getTime());
        deadline.setHours(19, 45);
        this.form.controls.registrationDeadline.setValue(deadline);
      }
    });
  }

  public reset() {
    this.form.reset();
  }

  public submit() {
    if (!this.form.valid) {
      this.form.markAllAsTouched();
      return;
    }

    const { date, registrationDeadline } = this.form.value;
    if (!date || !registrationDeadline) return;

    // A day picked in the calendar carries the current time; only minutes are chosen here.
    const deadline = new Date(registrationDeadline);
    deadline.setSeconds(0, 0);
    this.submitted.emit({ date, registrationDeadline: deadline });
  }
}
