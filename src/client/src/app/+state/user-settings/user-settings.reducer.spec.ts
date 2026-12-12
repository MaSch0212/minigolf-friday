import { provideState } from '@ngrx/store';

import {
  loadUserSettingsAction,
  resetUserSettingsActionStateAction,
  selectUserSettings,
  selectUserSettingsActionState,
  updateUserSettingsAction,
} from '.';
import { userSettingsFeature } from './user-settings.feature';
import { aSettings } from '../../../testing/data';
import { setupState } from '../../../testing/state';

describe('user settings reducer', () => {
  const setup = () => setupState([provideState(userSettingsFeature)]);

  it('stores loaded settings and applies updates', () => {
    const { store, read } = setup();

    store.dispatch(loadUserSettingsAction({}));
    expect(read(selectUserSettingsActionState('load')).state).toBe('starting');
    store.dispatch(loadUserSettingsAction.success({}, aSettings()));
    store.dispatch(updateUserSettingsAction({ notifyOnEventStart: false }));
    store.dispatch(
      updateUserSettingsAction.success(
        { notifyOnEventStart: false, notifyOnEventPublish: undefined },
        undefined
      )
    );

    expect(read(selectUserSettings)).toEqual(aSettings({ notifyOnEventStart: false }));
    expect(read(selectUserSettingsActionState('update')).state).toBe('success');
  });

  it('resets an action state', () => {
    const { store, read } = setup();
    store.dispatch(loadUserSettingsAction.success({}, aSettings()));

    store.dispatch(resetUserSettingsActionStateAction({ scope: 'load' }));

    expect(read(selectUserSettingsActionState('load')).state).toBe('none');
  });
});
