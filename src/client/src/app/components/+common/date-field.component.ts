import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Platform } from '@awdlab/jig/api/ng';
import { JigButton } from '@awdlab/jig/button';
import { JigCalendar } from '@awdlab/jig/calendar';
import { JigDialog } from '@awdlab/jig/dialog';
import { JigInputField } from '@awdlab/jig/input-field';
import { JigMaskInput } from '@awdlab/jig/mask-input';

import { ErrorTextDirective } from '../../directives/error-text.directive';
import { TranslateService } from '../../services/translate.service';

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
  host: { '[class.has-picker]': 'hasTouchScreen()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateFieldComponent {
  private readonly _translateService = inject(TranslateService);

  public readonly control = input.required<FormControl<Date | null>>();
  public readonly label = input.required<string>();
  public readonly testId = input.required<string>();
  public readonly showTime = input(false);

  protected readonly translations = this._translateService.translations;
  // jig's own check, so that the button is there exactly when jig has no popup.
  protected readonly hasTouchScreen = inject(Platform).isTouchDevice;
  private readonly _calendar = viewChild.required<JigCalendar>('calendar');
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

    // jig keeps the previous date while the input is only partly filled, which would be saved
    // although something else is shown. jig does not expose its input, hence the cast.
    const mask = computed(() =>
      (this._calendar() as unknown as { _mask(): JigMaskInput | undefined })._mask()
    );
    const isIncomplete = computed(() => {
      const input = mask();
      return !!input && !input.empty() && !input.complete();
    });
    effect(() => {
      if (!isIncomplete()) return;
      untracked(() => {
        const control = this.control();
        if (control.value === null) return;
        control.setValue(null);
        control.markAsDirty();
      });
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
