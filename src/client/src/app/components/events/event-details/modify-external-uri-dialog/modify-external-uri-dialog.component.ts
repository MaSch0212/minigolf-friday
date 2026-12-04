import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  ElementRef,
  viewChild,
} from '@angular/core';
import { JigButton } from '@awdlab/jig/button';
import { JigDialog } from '@awdlab/jig/dialog';
import { JigInput } from '@awdlab/jig/input';
import { JigInputField } from '@awdlab/jig/input-field';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';

import { updateEventAction } from '../../../../+state/events';
import { Event } from '../../../../models/parsed-models';
import { TranslateService } from '../../../../services/translate.service';

@Component({
  selector: 'app-modify-external-uri-dialog',
  imports: [FormsModule, JigButton, JigDialog, JigInput, JigInputField],
  templateUrl: './modify-external-uri-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModifyExternalUriDialogComponent {
  private readonly _store = inject(Store);
  private readonly _translateService = inject(TranslateService);

  protected readonly translations = this._translateService.translations;
  public readonly event = input.required<Event>();
  protected readonly visible = signal(false);
  protected readonly externalUri = signal('');

  private readonly _inputElement = viewChild.required('inputElement', { read: ElementRef });

  public open(currentValue: string | null | undefined) {
    this.visible.set(true);
    this.externalUri.set(currentValue != null ? (currentValue as string) : '');
  }

  protected updateExternalUri() {
    const event = this.event();
    if (!event) return;

    this._store.dispatch(
      updateEventAction({
        eventId: event.id,
        externalUri: this.externalUri(),
      })
    );

    this.visible.set(false);
  }

  protected clearExternalUri() {
    this.externalUri.set('');
    this._inputElement().nativeElement.focus();
  }
}
