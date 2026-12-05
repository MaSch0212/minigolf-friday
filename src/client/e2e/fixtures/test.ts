import { test as base, expect } from '@playwright/test';
import { PlaywrightEasyNetworkStub } from 'playwright-easy-network-stub';

import { NOW, aUser } from './data';
import { disableAnimations } from './no-animations';
import { FakeRealtime } from './realtime';
import { ServiceWorkerControl } from './service-worker';
import { ApiUser } from '../../src/app/api/models';
import { ApiStubs } from '../../src/app/api/stubs';

export const VAPID_PUBLIC_KEY =
  'BKJZDFC-2bfX_haLCCzYKt6wljyeGvW5mrB_I_MEvl0m8UgjK6RgEMvSHWMQriHWZacrT5_jQgp-vEMIerV9B8E';

export type TestOptions = {
  /** Whether the app under test is expected to ship a service worker. */
  expectServiceWorker: boolean;
};

type Fixtures = {
  /** The stubbed backend. A request nobody stubbed fails the test. */
  api: ApiStubs;
  realtime: FakeRealtime;
  serviceWorker: ServiceWorkerControl;
  /** Makes the next page load start signed in. Call before the first navigation. */
  signIn: (overrides?: Partial<ApiUser>) => Promise<ApiUser>;
  browserSetup: void;
};

export const test = base.extend<TestOptions & Fixtures>({
  expectServiceWorker: [true, { option: true }],

  browserSetup: [
    async ({ context, page }, use) => {
      // Starts the clock at NOW and lets it run: with a frozen one, debounces never fire.
      await page.clock.install({ time: NOW });
      await disableAnimations(context);
      await context.addInitScript(() => {
        // Only on the first load of a tab, so that reloads keep what the app stored.
        if (sessionStorage.getItem('e2e-defaults')) return;
        sessionStorage.setItem('e2e-defaults', 'true');
        localStorage.setItem('minigolf-friday-manager-lang', 'en');
        localStorage.setItem('has_configured_push', 'true');
      });
      await use();
    },
    { auto: true },
  ],

  api: [
    async ({ context }, use) => {
      const stub = new PlaywrightEasyNetworkStub(/^https?:\/\/localhost:\d+\/(api\/|\.well-known)/);
      await stub.init(context);
      const failures: string[] = [];
      stub['_config'].errorLogger = (error: { message: string }) => failures.push(error.message);
      stub['_config'].failer = () => {};

      const api = new ApiStubs(stub, { rememberRequests: true });
      api.wellKnown.stubGetWellKnownConfiguration(respondWith =>
        respondWith(200, { vapidPublicKey: VAPID_PUBLIC_KEY })
      );

      await use(api);

      stub.retire();
      expect(failures, 'requests that were not stubbed correctly').toEqual([]);
    },
    { auto: true },
  ],

  realtime: [
    async ({ context }, use) => {
      const realtime = new FakeRealtime();
      await realtime.install(context);
      await use(realtime);
    },
    { auto: true },
  ],

  serviceWorker: async ({ page, context }, use) => {
    await use(new ServiceWorkerControl(page, context));
  },

  signIn: async ({ context }, use) => {
    await use(async overrides => {
      const user = aUser(overrides);
      const token = {
        token: 'jwt',
        expiresAt: new Date(NOW.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        user,
      };
      await context.addInitScript(tokenInfo => {
        if (sessionStorage.getItem('e2e-signed-in')) return;
        sessionStorage.setItem('e2e-signed-in', 'true');
        localStorage.setItem('access_token_info', JSON.stringify(tokenInfo));
        localStorage.setItem('login_token', 'password');
      }, token);
      return user;
    });
  },
});

export { expect };
