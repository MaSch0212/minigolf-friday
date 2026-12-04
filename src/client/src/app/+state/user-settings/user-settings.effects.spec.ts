import { TestBed } from '@angular/core/testing';

import { loadUserSettingsAction, selectUserSettings, updateUserSettingsAction } from '.';
import { provideUserSettingsState } from './user-settings.feature';
import { keepUserSettingsLoaded } from './user-settings.utils';
import { aSettings } from '../../../testing/data';
import { okResponse, settle, setupState } from '../../../testing/state';
import { UserSettingsService } from '../../api/services';

describe('user settings effects', () => {
  function setup() {
    const api = {
      getUserSettings: jest.fn().mockResolvedValue(okResponse({ settings: aSettings() })),
      updateUserSettings: jest.fn().mockResolvedValue(okResponse(null)),
    };
    const state = setupState([
      { provide: UserSettingsService, useValue: api },
      provideUserSettingsState(),
    ]);
    return { ...state, api };
  }

  it('loads and updates the settings', async () => {
    const { store, read, api } = setup();

    store.dispatch(loadUserSettingsAction({}));
    await settle();
    store.dispatch(updateUserSettingsAction({ enableNotifications: false }));
    await settle();

    expect(api.updateUserSettings).toHaveBeenCalledWith({ body: { enableNotifications: false } });
    expect(read(selectUserSettings)).toEqual(aSettings({ enableNotifications: false }));
  });

  it('reloads when the settings changed on the server', async () => {
    const { store, realtime, api } = setup();
    store.dispatch(loadUserSettingsAction({}));
    await settle();

    realtime.userSettingsChanged.next({});
    await settle();

    expect(api.getUserSettings).toHaveBeenCalledTimes(2);
  });

  it('keepUserSettingsLoaded loads again after the server reconnected', async () => {
    const { realtime, api } = setup();
    TestBed.runInInjectionContext(() => keepUserSettingsLoaded());
    await settle();

    realtime.onReconnected$.next();
    await settle();

    expect(api.getUserSettings).toHaveBeenCalledTimes(2);
  });
});
