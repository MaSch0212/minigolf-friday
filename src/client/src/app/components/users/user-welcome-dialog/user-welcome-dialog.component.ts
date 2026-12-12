import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { JigButton } from '@awdlab/jig/button';
import { JigDialog } from '@awdlab/jig/dialog';
import { JigSpinner } from '@awdlab/jig/spinner';
import { Store } from '@ngrx/store';
import copyToClipboard from 'copy-to-clipboard';

import { isActionBusy } from '../../../+state/action-state';
import {
  loadUserLoginTokenAction,
  selectUserLoginToken,
  selectUsersActionState,
} from '../../../+state/users';
import { User } from '../../../models/parsed-models';
import { ToastService } from '../../../services/toast.service';
import { TranslateService } from '../../../services/translate.service';
import { selectSignal } from '../../../utils/ngrx.utils';

@Component({
  selector: 'app-user-welcome-dialog',
  imports: [JigButton, JigDialog, JigSpinner],
  templateUrl: './user-welcome-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserWelcomeDialogComponent {
  private readonly _toastService = inject(ToastService);
  private readonly _store = inject(Store);
  protected readonly translations = inject(TranslateService).translations;

  protected readonly visible = signal(false);
  protected readonly user = signal<User | undefined>(undefined);
  private readonly _loadTokenState = selectSignal(selectUsersActionState('loadLoginToken'));
  protected readonly isLoading = computed(() => isActionBusy(this._loadTokenState()));
  protected readonly loginToken = selectSignal(
    computed(() => selectUserLoginToken(this.user()?.id))
  );

  protected loadLoginToken() {
    if (this.loginToken()) {
      return;
    }

    const user = this.user();
    if (!user) return;

    this._store.dispatch(loadUserLoginTokenAction({ userId: user.id }));
  }

  public open(user: User) {
    this.user.set(user);
    this.loadLoginToken();
    this.visible.set(true);
  }

  protected copyWelcomeMessage() {
    const message = this.translations.users_userWelcomeDialog_welcomeMessage({
      url: (document.head.querySelector('base') as HTMLBaseElement).href,
    });
    copyToClipboard(message);
    this._toastService.show({
      severity: 'success',
      summary: this.translations.users_userWelcomeDialog_welcomeMessageCopied(),
      life: 2000,
    });
  }

  protected copyPassword(password: string) {
    copyToClipboard(password);
    this._toastService.show({
      severity: 'success',
      summary: this.translations.users_dialog_loginTokenCopied(),
      life: 2000,
    });
  }
}
