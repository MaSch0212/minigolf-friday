import { TestBed } from '@angular/core/testing';

import {
  addUserAction,
  loadUserLoginTokenAction,
  loadUsersAction,
  removeUserAction,
  selectUser,
  updateUserAction,
  userSelectors,
} from '.';
import { provideUsersState } from './users.feature';
import { keepUsersLoaded } from './users.utils';
import { aUser } from '../../../testing/data';
import { okResponse, settle, setupState } from '../../../testing/state';
import { UserAdministrationService } from '../../api/services';

describe('users effects', () => {
  function setup() {
    const api = {
      getUsers: jest.fn().mockResolvedValue(okResponse({ users: [aUser()] })),
      getUser: jest.fn().mockResolvedValue(okResponse({ user: aUser({ id: 'u2', alias: 'Bob' }) })),
      createUser: jest.fn().mockResolvedValue(okResponse({ user: aUser(), loginToken: 'new' })),
      updateUser: jest.fn().mockResolvedValue(okResponse(null)),
      deleteUser: jest.fn().mockResolvedValue(okResponse(null)),
      getUserLoginToken: jest.fn().mockResolvedValue(okResponse({ loginToken: 'secret' })),
    };
    const state = setupState([
      { provide: UserAdministrationService, useValue: api },
      provideUsersState(),
    ]);
    return { ...state, api };
  }

  it('loads the users', async () => {
    const { store, read, api } = setup();

    store.dispatch(loadUsersAction({}));
    await settle();

    expect(api.getUsers).toHaveBeenCalledTimes(1);
    expect(read(userSelectors.selectAll)).toEqual([aUser()]);
  });

  it('creates a user and keeps the login token', async () => {
    const { store, read, api } = setup();
    const { alias, roles, playerPreferences } = aUser();

    store.dispatch(addUserAction({ alias, roles, playerPreferences }));
    await settle();

    expect(api.createUser).toHaveBeenCalledWith({ body: { alias, roles, playerPreferences } });
    expect(read(selectUser('u1'))?.loginToken).toBe('new');
  });

  it('sends only the differences when updating a user', async () => {
    const { store, api } = setup();
    store.dispatch(loadUsersAction({}));
    await settle();

    store.dispatch(
      updateUserAction(
        aUser({
          alias: 'Alicia',
          roles: ['admin'],
          playerPreferences: { avoid: ['u2'], prefer: [] },
        })
      )
    );
    await settle();

    expect(api.updateUser).toHaveBeenCalledWith({
      userId: 'u1',
      body: {
        alias: 'Alicia',
        addRoles: ['admin'],
        removeRoles: ['player'],
        playerPreferences: { addAvoid: ['u2'], removeAvoid: [], addPrefer: [], removePrefer: [] },
      },
    });
  });

  it('deletes a user and loads the login token', async () => {
    const { store, read, api } = setup();
    store.dispatch(loadUsersAction({}));
    await settle();

    store.dispatch(loadUserLoginTokenAction({ userId: 'u1' }));
    await settle();
    expect(api.getUserLoginToken).toHaveBeenCalledWith({ userId: 'u1' });
    expect(read(selectUser('u1'))?.loginToken).toBe('secret');

    store.dispatch(removeUserAction({ userId: 'u1' }));
    await settle();
    expect(api.deleteUser).toHaveBeenCalledWith({ userId: 'u1' });
    expect(read(userSelectors.selectAll)).toEqual([]);
  });

  it('follows realtime changes', async () => {
    const { read, realtime, api } = setup();

    realtime.userChanged.next({ userId: 'u2', changeType: 'updated' });
    await settle();
    expect(api.getUser).toHaveBeenCalledWith({ userId: 'u2' });
    expect(read(userSelectors.selectIds)).toEqual(['u2']);

    realtime.userChanged.next({ userId: 'u2', changeType: 'deleted' });
    await settle();
    expect(read(userSelectors.selectIds)).toEqual([]);
  });

  it('keepUsersLoaded loads again after the server reconnected', async () => {
    const { realtime, api } = setup();
    TestBed.runInInjectionContext(() => keepUsersLoaded());
    await settle();

    realtime.onReconnected$.next();
    await settle();

    expect(api.getUsers).toHaveBeenCalledTimes(2);
  });
});
