import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import {
  ApplicationConfig,
  provideZonelessChangeDetection,
  isDevMode,
  provideAppInitializer,
  inject,
  Injector,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { provideJigControls } from '@awdlab/jig/api/ng';
import { withDefaultIcons } from '@awdlab/jig/default-icons';
import { withToasts } from '@awdlab/jig/toast';
import { provideRouterStore, routerReducer } from '@ngrx/router-store';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { provideAppState } from './+state/app';
import { provideEventsState } from './+state/events';
import { provideMapsState } from './+state/maps';
import { providePlayerEventsState } from './+state/player-events';
import { provideUserSettingsState } from './+state/user-settings';
import { provideUsersState } from './+state/users';
import { provideApi } from './api/services';
import { routes } from './app.routes';
import { environment } from './environments/environment';
import { AuthInterceptor } from './services/auth.interceptor';
import { AuthService } from './services/auth.service';
import { ThemeService } from './services/theme.service';
import { UpdateService } from './services/update.service';
import { WebPushService } from './services/web-push.service';
import { appTheme } from './theme';
import { animationsDisabled } from './utils/automation.utils';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideJigControls(
      {
        theme: { preset: appTheme },
        disableAnimations: animationsDisabled(),
        defaults: { inputField: { showRequiredMarker: true } },
        // The translate service owns <html lang>.
        syncDocumentLang: false,
      },
      withDefaultIcons(),
      withToasts()
    ),
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    provideApi({ rootUrl: '' }),
    provideStore({
      router: routerReducer,
    }),
    provideRouterStore(),
    provideStoreDevtools({
      name: `Minigolf Friday (${Math.random().toString(16).substring(2)})`,
      autoPause: true,
      maxAge: 1000,
    }),
    provideAppState(),
    provideUsersState(),
    provideMapsState(),
    provideEventsState(),
    providePlayerEventsState(),
    provideUserSettingsState(),
    environment.getProviders(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    {
      provide: HTTP_INTERCEPTORS,
      multi: true,
      useClass: AuthInterceptor,
    },
    provideAppInitializer(async () => {
      inject(UpdateService);
      inject(ThemeService);
      const authService = inject(AuthService);
      const injector = inject(Injector);
      await authService.init();
      injector.get(WebPushService);
    }),
  ],
};
