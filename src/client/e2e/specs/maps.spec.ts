import { aMap } from '../fixtures/data';
import { expect, test } from '../fixtures/test';
import { MapsPage } from '../pages/maps.page';

test.beforeEach(async ({ api, signIn }) => {
  await signIn();
  api.mapAdministration.stubGetMaps(respondWith =>
    respondWith(200, { maps: [aMap(), aMap({ id: 'windmill', name: 'Windmill' })] })
  );
});

test('lists the maps', async ({ page }) => {
  const maps = new MapsPage(page);

  await maps.goto();

  await expect(maps.rows).toHaveText(['Castle', 'Windmill']);
});

test('filters the maps', async ({ page }) => {
  const maps = new MapsPage(page);
  await maps.goto();

  await maps.filter.fill('wind');

  await expect(maps.rows).toHaveText(['Windmill']);
});

test('adds a map', async ({ page, api }) => {
  api.mapAdministration.stubCreateMap(respondWith =>
    respondWith(201, { map: aMap({ id: 'loop', name: 'Loop' }) })
  );
  const maps = new MapsPage(page);
  await maps.goto();

  await maps.add.click();
  await maps.dialog.name.fill('Loop');
  await maps.dialog.save.click();

  await maps.dialog.expectOpened(false);
  await expect(maps.rows).toHaveText(['Castle', 'Loop', 'Windmill']);
  expect(api.mapAdministration.createMapRequests.map(x => x.body)).toEqual([{ name: 'Loop' }]);
});

test('renames a map', async ({ page, api }) => {
  api.mapAdministration.stubUpdateMap(respondWith => respondWith(200));
  const maps = new MapsPage(page);
  await maps.goto();

  await maps.editButton('Castle').click();
  await maps.dialog.name.expectValue('Castle');
  await maps.dialog.name.fill('Tower');
  await maps.dialog.save.click();

  await expect(maps.rows).toHaveText(['Tower', 'Windmill']);
  const [request] = api.mapAdministration.updateMapRequests;
  expect(request.params).toEqual({ mapId: 'castle' });
  expect(request.body).toEqual({ name: 'Tower' });
});

test('deletes a map after confirmation', async ({ page, api }) => {
  api.mapAdministration.stubDeleteMap(respondWith => respondWith(200));
  const maps = new MapsPage(page);
  await maps.goto();

  await maps.deleteButton('Castle').click();
  await maps.confirm.expectOpened();
  await maps.confirm.accept();

  await expect(maps.rows).toHaveText(['Windmill']);
  expect(api.mapAdministration.deleteMapRequests.map(x => x.params)).toEqual([{ mapId: 'castle' }]);
});
