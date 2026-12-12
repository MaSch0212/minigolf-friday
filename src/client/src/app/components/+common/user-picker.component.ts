import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { JigItem, transformToJigItems } from '@awdlab/jig/api';
import { JigAutofocus } from '@awdlab/jig/directives';
import { JigInput } from '@awdlab/jig/input';
import { JigInputField } from '@awdlab/jig/input-field';
import { JigListBox } from '@awdlab/jig/list-box';
import { JigPopover } from '@awdlab/jig/popover';

import { User } from '../../models/parsed-models';
import { UserItemComponent } from '../users/user-item/user-item.component';

export type UserGroup = { label: string; items: User[] };

function toItems(users: User[]): JigItem<User, string>[] {
  return [...transformToJigItems(users, { label: 'alias', value: 'id' })];
}

/** A popover with a filterable list of users, opened next to the element passed to `open`. */
@Component({
  selector: 'app-user-picker',
  imports: [JigAutofocus, JigInput, JigInputField, JigListBox, JigPopover, UserItemComponent],
  templateUrl: './user-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserPickerComponent {
  public readonly users = input<User[]>([]);
  /** Shows the users under headings instead of as a flat list. */
  public readonly groups = input<UserGroup[]>();
  public readonly testId = input.required<string>();
  public readonly picked = output<User>();

  protected readonly anchor = signal<HTMLElement | undefined>(undefined);
  protected readonly isOpen = signal(false);
  protected readonly filterText = signal('');
  protected readonly items = computed<JigItem<User, string>[]>(() => {
    const groups = this.groups();
    return groups
      ? groups
          .filter(group => group.items.length > 0)
          .map(group => ({ label: group.label, value: group.label, items: toItems(group.items) }))
      : toItems(this.users());
  });

  public open(anchor: EventTarget | null) {
    this.anchor.set(anchor as HTMLElement);
    this.filterText.set('');
    this.isOpen.set(true);
  }

  protected pick(id: string) {
    const all = this.groups()?.flatMap(x => x.items) ?? this.users();
    const user = all.find(x => x.id === id);
    this.isOpen.set(false);
    if (user) {
      this.picked.emit(user);
    }
  }
}
