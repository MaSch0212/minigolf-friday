import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';

import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { FooterComponent } from './footer/footer.component';
import { MenuComponent } from './menu/menu.component';
import { NotificationPromptDialogComponent } from './notification-prompt-dialog/notification-prompt-dialog.component';
import { environment } from '../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { WebPushService } from '../../services/web-push.service';

@Component({
  selector: 'app-root',
  imports: [
    ConfirmDialogComponent,
    FooterComponent,
    MenuComponent,
    NotificationPromptDialogComponent,
    RouterOutlet,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  private readonly _authService = inject(AuthService);
  private readonly _webPushService = inject(WebPushService);

  private readonly _notificationPromptDialog = viewChild.required(
    NotificationPromptDialogComponent
  );

  protected isLoggedIn = this._authService.isAuthorized;
  protected version = environment.version;

  constructor() {
    this._webPushService.onPromptNotification
      .pipe(takeUntilDestroyed())
      .subscribe(() => this._notificationPromptDialog().open());
  }
}
