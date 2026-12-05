import { provideAppState, selectAppTitle, setTitleAction } from '.';
import { setupState } from '../../../testing/state';

describe('app state', () => {
  it('stores the page title', () => {
    const { store, read } = setupState([provideAppState()]);

    store.dispatch(setTitleAction({ title: 'nav_maps', translate: true }));

    expect(read(selectAppTitle)).toEqual({ title: 'nav_maps', translate: true });
  });

  it('does not translate by default', () => {
    const { store, read } = setupState([provideAppState()]);

    store.dispatch(setTitleAction({ title: 'Plain' }));

    expect(read(selectAppTitle)).toEqual({ title: 'Plain', translate: false });
  });
});
