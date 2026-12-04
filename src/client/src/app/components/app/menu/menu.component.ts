import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JigButton } from '@awdlab/jig/button';
import { JigMenu } from '@awdlab/jig/menu';
import { JigPopover } from '@awdlab/jig/popover';
import { JigTooltip } from '@awdlab/jig/tooltip';
import { Store } from '@ngrx/store';

import { selectAppTitle } from '../../../+state/app';
import { AuthService } from '../../../services/auth.service';
import { RealtimeEventsService } from '../../../services/realtime-events.service';
import { TranslateService, TranslationKey } from '../../../services/translate.service';
import { UpdateService } from '../../../services/update.service';
import { chainSignals } from '../../../utils/signal.utils';

function navItem(id: string, label: string, iconClass: string, route: string) {
  return { id, label, iconClass, route };
}

@Component({
  selector: 'app-menu',
  imports: [CommonModule, JigButton, JigMenu, JigPopover, JigTooltip, RouterLink],
  templateUrl: './menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './menu.component.scss',
})
export class MenuComponent {
  private readonly _store = inject(Store);
  private readonly _translateService = inject(TranslateService);
  private readonly _authService = inject(AuthService);
  private readonly _realtimeEventsService = inject(RealtimeEventsService);
  private readonly _updateService = inject(UpdateService);

  protected readonly translations = this._translateService.translations;
  protected readonly title = chainSignals(this._store.selectSignal(selectAppTitle), title =>
    computed(() =>
      title().translate ? this.translations[title().title as TranslationKey]() : title().title
    )
  );
  protected readonly isLoggedIn = this._authService.isAuthorized;
  protected readonly isAdmin = computed(
    () => this._authService.user()?.roles.includes('admin') ?? false
  );
  protected readonly newVersionAvailable = this._updateService.newVersionAvailable;

  protected readonly isServerConnected = this._realtimeEventsService.isConnected;

  protected readonly navItems = computed(() => [
    navItem('home', this.translations.nav_home(), 'i-[mdi--home]', '/home'),
    navItem('maps', this.translations.nav_maps(), 'i-[mdi--golf]', '/manage/maps'),
    navItem('users', this.translations.nav_users(), 'i-[mdi--account-multiple]', '/manage/users'),
    navItem('events', this.translations.nav_events(), 'i-[mdi--calendar]', '/manage/events'),
    navItem('settings', this.translations.nav_settings(), 'i-[mdi--cog]', '/user-settings'),
  ]);

  protected updateApp() {
    location.reload();
  }
}
