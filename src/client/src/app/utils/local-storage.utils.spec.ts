import { getLocalStorage, setLocalStorage } from './local-storage.utils';

describe('local storage utils', () => {
  beforeEach(() => localStorage.clear());

  it('stores values under the app prefix', () => {
    setLocalStorage('lang', 'de');

    expect(localStorage.getItem('minigolf-friday-manager-lang')).toBe('de');
    expect(getLocalStorage('lang')).toBe('de');
  });

  it('removes the value when set to null', () => {
    setLocalStorage('lang', 'de');

    setLocalStorage('lang', null);

    expect(getLocalStorage('lang')).toBeNull();
  });
});
