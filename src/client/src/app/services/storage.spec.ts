import {
  getAuthTokenInfo,
  getHasConfiguredPush,
  getLoginToken,
  setAuthTokenInfo,
  setHasConfiguredPush,
  setLoginToken,
} from './storage';
import { aUser } from '../../testing/data';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('stores the auth token with its expiration date', () => {
    const info = { token: 'jwt', expiresAt: new Date(2030, 5, 14), user: aUser() };

    setAuthTokenInfo(info);

    expect(getAuthTokenInfo()).toEqual(info);
  });

  it('stores and removes the login token', () => {
    setLoginToken('secret');
    expect(getLoginToken()).toBe('secret');

    setLoginToken(null);
    expect(getLoginToken()).toBeNull();
  });

  it('remembers that push was configured', () => {
    expect(getHasConfiguredPush()).toBe(false);

    setHasConfiguredPush(true);

    expect(getHasConfiguredPush()).toBe(true);
  });
});
