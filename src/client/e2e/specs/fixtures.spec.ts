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

// An animated dialog stays visible after it has closed, and what a test types then is lost.
test('the app does not animate its controls for a test', async ({ page }) => {
  const durations = await page
    .getByTestId('login-submit')
    .evaluate(x => [getComputedStyle(x).transitionDuration, getComputedStyle(x).animationDuration]);

  expect(
    durations
      .join(', ')
      .split(', ')
      .filter(x => x !== '0s')
  ).toEqual([]);
});
