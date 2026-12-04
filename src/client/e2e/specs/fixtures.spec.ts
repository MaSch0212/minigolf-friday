import { expect, test } from '../fixtures/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
});

test('a stubbed call is answered', async ({ page }) => {
  const status = await page.evaluate(async () => (await fetch('/.well-known')).status);

  expect(status).toBe(200);
});

test('an api call without a stub fails the test', async ({ page }) => {
  test.fail(true, 'The fixture must turn the unstubbed request into a failure.');

  await page.evaluate(() => fetch('/api/not-stubbed').catch(() => undefined));
});
