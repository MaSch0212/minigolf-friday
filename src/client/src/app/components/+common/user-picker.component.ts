import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { transformToJigItems } from '@awdlab/jig/api';
import { JigAutofocus } from '@awdlab/jig/directives';
import { JigInput } from '@awdlab/jig/input';
import { JigInputField } from '@awdlab/jig/input-field';
import { JigListBox } from '@awdlab/jig/list-box';
import { JigPopover } from '@awdlab/jig/popover';

import { User } from '../../models/parsed-models';
import { UserItemComponent } from '../users/user-item/user-item.component';

/** A popover with a filterable list of users, opened next to the element passed to `open`. */
@Component({
  selector: 'app-user-picker',
  imports: [JigAutofocus, JigInput, JigInputField, JigListBox, JigPopover, UserItemComponent],
  templateUrl: './user-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserPickerComponent {
  public readonly users = input.required<User[]>();
  public readonly testId = input.required<string>();
  public readonly picked = output<User>();

  protected readonly anchor = signal<HTMLElement | undefined>(undefined);
  protected readonly isOpen = signal(false);
  protected readonly filterText = signal('');
  protected readonly items = computed(() =>
    transformToJigItems(this.users(), { label: 'alias', value: 'id' })
  );

  public open(anchor: EventTarget | null) {
    this.anchor.set(anchor as HTMLElement);
    this.filterText.set('');
    this.isOpen.set(true);
  }

  protected pick(id: string) {
    const user = this.users().find(x => x.id === id);
    this.isOpen.set(false);
    if (user) {
      this.picked.emit(user);
    }
  }
}
