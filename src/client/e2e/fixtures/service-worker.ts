import { BrowserContext, Page, expect } from '@playwright/test';

export const PUSH_ENDPOINT = 'https://push.example.invalid/subscription';
/** The base64 form of the keys of the faked push subscription. */
export const PUSH_KEY = 'AQID';

/** Access to the app's real service worker; only the edges of the browser are faked. */
export class ServiceWorkerControl {
  constructor(
    private readonly _page: Page,
    private readonly _context: BrowserContext
  ) {}

  /** `ng serve` has no service worker, the production build does. */
  public async isAvailable(): Promise<boolean> {
    const response = await this._page.request.get('/ngsw.json');
    return response.ok() && !!response.headers()['content-type']?.includes('json');
  }

  /** Resolves once the service worker controls the page and has installed the app. */
  public async waitForControl(): Promise<void> {
    await this._page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const controlled = () => !!navigator.serviceWorker.controller;
    await this._page.waitForFunction(controlled, undefined, { timeout: 10_000 }).catch(async () => {
      await this._page.reload();
      await this._page.waitForFunction(controlled);
    });
    // Controlling the page is not enough: until Angular's worker has stored its first version of
    // the app, a version published now would be installed as the first one.
    await expect
      .poll(() => this._page.evaluate(async () => (await fetch('/ngsw/state')).text()), {
        timeout: 30_000,
      })
      .toMatch(/Latest manifest hash: [0-9a-f]{40}/);
  }

  /**
   * Reloads and resolves once the worker serves this page from its installed version, as on a
   * returning visit. Only such pages are told about new versions.
   */
  public async reloadThroughWorker(): Promise<void> {
    await this._page.reload();
    await expect
      .poll(() => this._page.evaluate(async () => (await fetch('/ngsw/state')).text()))
      .toMatch(/Clients: \S+/);
  }

  /**
   * Grants notifications and fakes the browser's push service, which is not reachable in tests.
   * Call before the first navigation.
   */
  public async fakePush(options: { subscribed: boolean }): Promise<void> {
    await this._context.grantPermissions(['notifications']);
    await this._context.addInitScript(
      ({ endpoint, subscribed }) => {
        const key = 'e2e-push-subscribed';
        if (sessionStorage.getItem(key) === null) sessionStorage.setItem(key, String(subscribed));
        const subscription = {
          endpoint,
          options: {},
          getKey: () => new Uint8Array([1, 2, 3]).buffer,
          toJSON: () => ({ endpoint }),
          unsubscribe: async () => {
            sessionStorage.setItem(key, 'false');
            return true;
          },
        } as unknown as PushSubscription;
        PushManager.prototype.subscribe = async () => {
          sessionStorage.setItem(key, 'true');
          return subscription;
        };
        PushManager.prototype.getSubscription = async () =>
          sessionStorage.getItem(key) === 'true' ? subscription : null;
      },
      { endpoint: PUSH_ENDPOINT, subscribed: options.subscribed }
    );
  }

  /** Delivers a push message to the service worker, as the push service would. */
  public async deliverPush(payload: object): Promise<void> {
    const session = await this._context.newCDPSession(this._page);
    const registrationId = new Promise<string>(resolve =>
      session.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
        if (registrations.length) resolve(registrations[0].registrationId);
      })
    );
    await session.send('ServiceWorker.enable');
    await session.send('ServiceWorker.deliverPushMessage', {
      origin: new URL(this._page.url()).origin,
      registrationId: await registrationId,
      data: JSON.stringify(payload),
    });
    await session.detach();
  }

  public notificationTitles(): Promise<string[]> {
    return this._page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      return (await registration.getNotifications()).map(x => x.title);
    });
  }

  /** Clicks the shown notification. Browsers offer no automation for it, so the event is raised. */
  public async clickNotification(): Promise<void> {
    const [worker] = this._context.serviceWorkers();
    expect(worker, 'a running service worker').toBeTruthy();
    await worker.evaluate(async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const scope = self as any;
      const [notification] = await scope.registration.getNotifications();
      scope.dispatchEvent(
        new scope.NotificationEvent('notificationclick', { notification, action: '' })
      );
    });
  }

  /** Makes the server offer a new version of the app. */
  public async publishNewVersion(): Promise<void> {
    await this._context.route(/\/ngsw\.json/, async route => {
      const response = await route.fetch();
      const manifest = await response.json();
      await route.fulfill({
        response,
        json: { ...manifest, timestamp: manifest.timestamp + 1, appData: { version: 'next' } },
      });
    });
  }
}
