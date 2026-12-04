import { provideState } from '@ngrx/store';

import {
  addUserAction,
  loadUserAction,
  loadUserLoginTokenAction,
  loadUsersAction,
  removeUserAction,
  resetUsersActionStateAction,
  selectUser,
  selectUserLoginToken,
  selectUsersActionState,
  updateUserAction,
  userSelectors,
} from '.';
import { usersFeature } from './users.feature';
import { aUser } from '../../../testing/data';
import { setupState } from '../../../testing/state';

describe('users reducer', () => {
  const setup = () => setupState([provideState(usersFeature)]);

  it('keeps loaded users sorted by alias', () => {
    const { store, read } = setup();

    store.dispatch(loadUsersAction({}));
    expect(read(selectUsersActionState('load')).state).toBe('starting');
    store.dispatch(loadUsersAction.success({}, [aUser({ id: 'u2', alias: 'Zed' }), aUser()]));

    expect(read(userSelectors.selectAll).map(x => x.alias)).toEqual(['Alice', 'Zed']);
    expect(read(selectUsersActionState('load')).state).toBe('success');
  });

  it('adds, updates and removes a user', () => {
    const { store, read } = setup();

    store.dispatch(addUserAction(aUser()));
    store.dispatch(addUserAction.success(aUser(), aUser()));
    expect(read(selectUsersActionState('add')).state).toBe('success');

    const renamed = aUser({ alias: 'Alicia' });
    store.dispatch(updateUserAction(renamed));
    store.dispatch(updateUserAction.success(renamed, undefined));
    expect(read(selectUser('u1'))?.alias).toBe('Alicia');
    expect(read(selectUsersActionState('update')).state).toBe('success');

    store.dispatch(removeUserAction({ userId: 'u1' }));
    store.dispatch(removeUserAction.success({ userId: 'u1' }, undefined));
    expect(read(userSelectors.selectAll)).toEqual([]);
    expect(read(selectUsersActionState('remove')).state).toBe('success');
  });

  it('upserts a single user and stores the login token', () => {
    const { store, read } = setup();

    store.dispatch(loadUserAction.success({ userId: 'u1' }, aUser()));
    store.dispatch(loadUserLoginTokenAction({ userId: 'u1' }));
    store.dispatch(loadUserLoginTokenAction.success({ userId: 'u1' }, { loginToken: 'secret' }));

    expect(read(selectUserLoginToken('u1'))).toBe('secret');
    expect(read(selectUsersActionState('loadLoginToken')).state).toBe('success');
  });

  it('resets an action state', () => {
    const { store, read } = setup();
    store.dispatch(loadUsersAction.success({}, []));

    store.dispatch(resetUsersActionStateAction({ scope: 'load' }));

    expect(read(selectUsersActionState('load')).state).toBe('none');
  });
});
