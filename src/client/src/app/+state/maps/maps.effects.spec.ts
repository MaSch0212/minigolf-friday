import { addMapAction, loadMapsAction, mapSelectors, removeMapAction, updateMapAction } from '.';
import { loadMapAction } from './actions/load-map.action';
import { provideMapsState } from './maps.feature';
import { keepMapsLoaded } from './maps.utils';
import { aMap } from '../../../testing/data';
import { okResponse, settle, setupState } from '../../../testing/state';
import { MapAdministrationService } from '../../api/services';
import { TestBed } from '@angular/core/testing';

describe('maps effects', () => {
  function setup() {
    const api = {
      getMaps: jest.fn().mockResolvedValue(okResponse({ maps: [aMap()] })),
      getMap: jest.fn().mockResolvedValue(okResponse({ map: aMap({ id: 'm2', name: 'Loop' }) })),
      createMap: jest.fn().mockResolvedValue(okResponse({ map: aMap() })),
      updateMap: jest.fn().mockResolvedValue(okResponse(null)),
      deleteMap: jest.fn().mockResolvedValue(okResponse(null)),
    };
    const state = setupState([
      { provide: MapAdministrationService, useValue: api },
      provideMapsState(),
    ]);
    return { ...state, api };
  }

  it('loads the maps', async () => {
    const { store, read, api } = setup();

    store.dispatch(loadMapsAction({}));
    await settle();

    expect(api.getMaps).toHaveBeenCalledTimes(1);
    expect(read(mapSelectors.selectAll)).toEqual([aMap()]);
  });

  it('creates, updates and deletes a map', async () => {
    const { store, read, api } = setup();

    store.dispatch(addMapAction({ name: 'Castle' }));
    await settle();
    store.dispatch(updateMapAction({ mapId: 'm1', name: 'Tower' }));
    await settle();

    expect(api.createMap).toHaveBeenCalledWith({ body: { name: 'Castle' } });
    expect(api.updateMap).toHaveBeenCalledWith({ mapId: 'm1', body: { name: 'Tower' } });
    expect(read(mapSelectors.selectAll).map(x => x.name)).toEqual(['Tower']);

    store.dispatch(removeMapAction({ mapId: 'm1' }));
    await settle();

    expect(api.deleteMap).toHaveBeenCalledWith({ mapId: 'm1' });
    expect(read(mapSelectors.selectAll)).toEqual([]);
  });

  it('loads a map the server reports as created and removes a deleted one', async () => {
    const { read, realtime, api, actions } = setup();

    realtime.mapChanged.next({ mapId: 'm2', changeType: 'created' });
    await settle();

    expect(api.getMap).toHaveBeenCalledWith({ mapId: 'm2' });
    expect(read(mapSelectors.selectIds)).toEqual(['m2']);
    expect(actions.map(x => x.type)).toContain(loadMapAction.success.type);

    realtime.mapChanged.next({ mapId: 'm2', changeType: 'deleted' });
    await settle();

    expect(read(mapSelectors.selectIds)).toEqual([]);
  });

  it('keepMapsLoaded loads again after the server reconnected', async () => {
    const { realtime, api } = setup();
    TestBed.runInInjectionContext(() => keepMapsLoaded());
    await settle();

    realtime.onReconnected$.next();
    await settle();

    expect(api.getMaps).toHaveBeenCalledTimes(2);
  });
});
