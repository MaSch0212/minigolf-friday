import {
  addMapAction,
  loadMapAction,
  loadMapsAction,
  mapSelectors,
  removeMapAction,
  resetMapActionStateAction,
  selectMapsActionState,
  updateMapAction,
} from '.';
import { mapsFeature } from './maps.feature';
import { aMap } from '../../../testing/data';
import { setupState } from '../../../testing/state';
import { provideState } from '@ngrx/store';

describe('maps reducer', () => {
  const setup = () => setupState([provideState(mapsFeature)]);
  const names = (maps: { name: string }[]) => maps.map(x => x.name);

  it('keeps loaded maps sorted by name', () => {
    const { store, read } = setup();

    store.dispatch(loadMapsAction({ reload: true }));
    expect(read(selectMapsActionState('load')).state).toBe('starting');
    store.dispatch(
      loadMapsAction.success({ reload: true }, [aMap({ id: 'm2', name: 'Windmill' }), aMap()])
    );

    expect(names(read(mapSelectors.selectAll))).toEqual(['Castle', 'Windmill']);
    expect(read(selectMapsActionState('load')).state).toBe('success');
  });

  it('upserts a single loaded map', () => {
    const { store, read } = setup();

    store.dispatch(loadMapAction.success({ mapId: 'm1' }, aMap()));

    expect(names(read(mapSelectors.selectAll))).toEqual(['Castle']);
  });

  it('adds, renames and removes a map', () => {
    const { store, read } = setup();

    store.dispatch(addMapAction({ name: 'Castle' }));
    expect(read(selectMapsActionState('add')).state).toBe('starting');
    store.dispatch(addMapAction.success({ name: 'Castle' }, aMap()));
    expect(read(selectMapsActionState('add')).state).toBe('success');

    store.dispatch(updateMapAction({ mapId: 'm1', name: 'Tower' }));
    store.dispatch(updateMapAction.success({ mapId: 'm1', name: 'Tower' }, undefined));
    expect(names(read(mapSelectors.selectAll))).toEqual(['Tower']);
    expect(read(selectMapsActionState('update')).state).toBe('success');

    store.dispatch(removeMapAction({ mapId: 'm1' }));
    store.dispatch(removeMapAction.success({ mapId: 'm1' }, undefined));
    expect(read(mapSelectors.selectAll)).toEqual([]);
    expect(read(selectMapsActionState('remove')).state).toBe('success');
  });

  it('resets an action state', () => {
    const { store, read } = setup();
    store.dispatch(loadMapsAction.success({}, []));

    store.dispatch(resetMapActionStateAction({ scope: 'load' }));

    expect(read(selectMapsActionState('load')).state).toBe('none');
  });
});
