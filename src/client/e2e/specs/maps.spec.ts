import { aMap } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { MapsPage } from '../pages/maps.page';

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  api.mapAdministration.stubGetMaps(respondWith =>
    respondWith(200, { maps: [aMap(), aMap({ id: 'windmill', name: 'Windmill' })] })
  );
});

test('lists, filters, adds, renames and deletes maps', async ({ page, api }) => {
  api.mapAdministration.stubCreateMap(respondWith =>
    respondWith(201, { map: aMap({ id: 'loop', name: 'Loop' }) })
  );
  api.mapAdministration.stubUpdateMap(respondWith => respondWith(200));
  api.mapAdministration.stubDeleteMap(respondWith => respondWith(200));
  const maps = new MapsPage(page);
  await maps.goto();

  await test.step('lists the maps', async () => {
    await expect(maps.rows).toHaveText(['Castle', 'Windmill']);
  });

  await test.step('filters them', async () => {
    await maps.filter.fill('wind');
    await expect(maps.rows).toHaveText(['Windmill']);
    await maps.filter.fill('');
    await expect(maps.rows).toHaveText(['Castle', 'Windmill']);
  });

  await test.step('adds a map', async () => {
    await maps.add.click();
    await maps.dialog.name.fill('Loop');
    await maps.dialog.save.click();

    await maps.dialog.expectOpened(false);
    await expect(maps.rows).toHaveText(['Castle', 'Loop', 'Windmill']);
    expect(api.mapAdministration.createMapRequests.map(x => x.body)).toEqual([{ name: 'Loop' }]);
  });

  await test.step('renames a map', async () => {
    await maps.editButton('Castle').click();
    await maps.dialog.name.expectValue('Castle');
    await maps.dialog.name.fill('Tower');
    await maps.dialog.save.click();

    await expect(maps.rows).toHaveText(['Loop', 'Tower', 'Windmill']);
    const [request] = api.mapAdministration.updateMapRequests;
    expect(request.params).toEqual({ mapId: 'castle' });
    expect(request.body).toEqual({ name: 'Tower' });
  });

  await test.step('deletes a map after confirmation', async () => {
    await maps.deleteButton('Tower').click();
    await maps.confirm.expectOpened();
    await maps.confirm.accept();

    await expect(maps.rows).toHaveText(['Loop', 'Windmill']);
    expect(api.mapAdministration.deleteMapRequests.map(x => x.params)).toEqual([
      { mapId: 'castle' },
    ]);
  });
});
