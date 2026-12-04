import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { JigButton } from '@awdlab/jig/button';
import { JigCalendar } from '@awdlab/jig/calendar';
import { JigDialog } from '@awdlab/jig/dialog';
import { JigInputField } from '@awdlab/jig/input-field';

import { ErrorTextDirective } from '../../directives/error-text.directive';
import { TranslateService } from '../../services/translate.service';
import { hasTouchScreen } from '../../utils/user-agent.utils';

/**
 * A date (and time) field with a picker. jig opens its calendar popup only without touch, so on
 * touch devices a button opens the calendar in a dialog.
 */
@Component({
  selector: 'app-date-field',
  imports: [
    ErrorTextDirective,
    JigButton,
    JigCalendar,
    JigDialog,
    JigInputField,
    ReactiveFormsModule,
  ],
  templateUrl: './date-field.component.html',
  // The picker button replaces jig's calendar icon, which does nothing on touch devices.
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    :host(.has-picker) ::ng-deep jig-calendar > div > jig-icon {
      display: none;
    }
  `,
  host: { '[class.has-picker]': 'hasTouchScreen' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateFieldComponent {
  private readonly _translateService = inject(TranslateService);

  public readonly control = input.required<FormControl<Date | null>>();
  public readonly label = input.required<string>();
  public readonly testId = input.required<string>();
  public readonly showTime = input(false);

  protected readonly translations = this._translateService.translations;
  protected readonly hasTouchScreen = hasTouchScreen;
  protected readonly pickerOpen = signal(false);
  protected readonly format = computed(() =>
    this.showTime()
      ? `${this._translateService.dateFormat()} HH:mm`
      : this._translateService.dateFormat()
  );
  protected readonly firstDayOfWeek = computed(() =>
    this._translateService.dateFormat() === 'dd.MM.yyyy' ? 'monday' : 'sunday'
  );

  constructor() {
    const changeDetector = inject(ChangeDetectorRef);
    // Changes made from outside (reset, mark as touched) must reach the error text.
    effect(onCleanup => {
      const subscription = this.control().events.subscribe(() => changeDetector.markForCheck());
      onCleanup(() => subscription.unsubscribe());
    });
  }

  protected pick(value: Date | null) {
    this.control().setValue(value);
    this.control().markAsDirty();
    if (!this.showTime()) {
      this.pickerOpen.set(false);
    }
  }
}
