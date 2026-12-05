import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';
import { getAuthTokenInfo, getLoginToken, setAuthTokenInfo, setLoginToken } from './storage';
import { aUser } from '../../testing/data';
import { AuthenticationService } from '../api/services';

describe('AuthService', () => {
  const minutes = (n: number) => n * 60 * 1000;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: new Date(2030, 5, 14, 12) });
  });
  afterEach(() => vi.useRealTimers());

  function tokenResponse(expiresInMinutes = 60) {
    return {
      ok: true,
      status: 200,
      body: {
        token: 'jwt',
        tokenExpiration: new Date(Date.now() + minutes(expiresInMinutes)).toISOString(),
        user: aUser(),
      },
    };
  }

  function setup(response: () => unknown = () => tokenResponse()) {
    const api = { getToken: vi.fn(async () => response()) };
    const router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthenticationService, useValue: api },
        { provide: Router, useValue: router },
      ],
    });
    return { api, router, service: TestBed.inject(AuthService) };
  }

  it('uses a stored token that is valid long enough', async () => {
    setAuthTokenInfo({
      token: 'stored',
      expiresAt: new Date(Date.now() + minutes(60)),
      user: aUser(),
    });
    const { service, api } = setup();

    await service.init();

    expect(service.token()?.token).toBe('stored');
    expect(api.getToken).not.toHaveBeenCalled();
  });

  it('signs in with a stored login token', async () => {
    setLoginToken('secret');
    const { service, api } = setup();

    await service.init();

    expect(api.getToken).toHaveBeenCalledWith({ body: { loginToken: 'secret' } });
    expect(service.isAuthorized()).toBe(true);
  });

  it('signs in and persists the token', async () => {
    const { service } = setup();

    await expect(service.signIn('secret')).resolves.toBe('success');
    TestBed.tick();

    expect(getLoginToken()).toBe('secret');
    expect(getAuthTokenInfo()?.token).toBe('jwt');
    expect(service.user()).toEqual(aUser());
  });

  it('reports an invalid login token', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { service } = setup(() => ({ ok: false, status: 401 }));

    await expect(service.signIn('wrong')).resolves.toBe('invalid-token');
  });

  it('refreshes the token a minute before it expires', async () => {
    const { service, api } = setup(() => tokenResponse(5));
    await service.signIn('secret');
    TestBed.tick();

    await vi.advanceTimersByTimeAsync(minutes(4) - 1000);
    expect(api.getToken).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);

    expect(api.getToken).toHaveBeenCalledTimes(2);
  });

  it('leaves a visitor who is not signed in where they are', async () => {
    const { service, router, api } = setup();
    await service.init();

    await service.ensureTokenNotExpired();

    expect(api.getToken).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('signs out, running registered actions first', async () => {
    const { service, router } = setup();
    await service.signIn('secret');
    TestBed.tick();
    const beforeSignOut = vi.fn(async () => {});
    service.onBeforeSignOut(beforeSignOut);

    await service.signOut();
    TestBed.tick();

    expect(beforeSignOut).toHaveBeenCalled();
    expect(getLoginToken()).toBeNull();
    expect(getAuthTokenInfo()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
