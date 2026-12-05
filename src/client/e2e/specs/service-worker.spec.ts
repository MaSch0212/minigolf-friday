import { aPlayerEvent, aSettings } from '../fixtures/data';
import { PUSH_ENDPOINT, PUSH_KEY } from '../fixtures/service-worker';
import { expect, test } from '../fixtures/test';
import { PlayerEventsPage } from '../pages/player-events.page';
import { Shell } from '../pages/shell.page';
import { UserSettingsPage } from '../pages/user-settings.page';

const registration = { lang: 'en', endpoint: PUSH_ENDPOINT, p256DH: PUSH_KEY, auth: PUSH_KEY };
const push = {
  notification: {
    title: 'Minigolf again!',
    body: 'You can now register.',
    data: {
      type: 'event-published',
      eventId: 'friday',
      onActionClick: {
        default: { url: '/events/friday', operation: 'navigateLastFocusedOrOpen' },
      },
    },
  },
};

// Only Chromium lets a test reach into a service worker, and the iPhone profile blocks it.
test.skip(({ browserName }) => browserName !== 'chromium', 'needs Chromium');

test('the production build ships a service worker', async ({
  serviceWorker,
  expectServiceWorker,
}) => {
  test.skip(!expectServiceWorker, 'ng serve has no service worker');

  expect(await serviceWorker.isAvailable()).toBe(true);
});

test.describe('with a service worker', () => {
  test.beforeEach(async ({ api, signIn, serviceWorker }) => {
    test.skip(!(await serviceWorker.isAvailable()), 'no service worker');
    await signIn({ roles: ['player'] });
    api.events.stubGetPlayerEvents(respondWith => respondWith(200, { events: [aPlayerEvent()] }));
    api.events.stubGetPlayerEvent(respondWith => respondWith(200, { event: aPlayerEvent() }));
    api.userSettings.stubGetUserSettings(respondWith =>
      respondWith(200, { settings: aSettings() })
    );
    api.userSettings.stubUpdateUserSettings(respondWith => respondWith(200));
    api.notifications.stubSubscribeToNotifications(respondWith => respondWith(200));
    api.notifications.stubUnsubscribeFromNotifications(respondWith => respondWith(200));
    api.notifications.stubSendNotification(respondWith => respondWith(200));
  });

  test('registers for push when the prompt is accepted', async ({
    page,
    context,
    api,
    serviceWorker,
  }) => {
    await serviceWorker.fakePush({ subscribed: false });
    await context.addInitScript(() => {
      if (sessionStorage.getItem('e2e-prompt')) return;
      sessionStorage.setItem('e2e-prompt', 'true');
      localStorage.removeItem('has_configured_push');
    });
    await new PlayerEventsPage(page).goto();
    await serviceWorker.waitForControl();
    const shell = new Shell(page);

    await shell.notificationPrompt.expectOpened();
    await shell.acceptNotifications.click();

    await shell.notificationPrompt.expectOpened(false);
    await expect
      .poll(() => api.notifications.subscribeToNotificationsRequests.map(x => x.body))
      .toContainEqual(registration);
  });

  test('turns push on and off in the settings', async ({ page, api, serviceWorker }) => {
    await serviceWorker.fakePush({ subscribed: false });
    const settings = new UserSettingsPage(page);
    await settings.goto();
    await serviceWorker.waitForControl();
    await settings.pushNotifications.expectValue(false);

    await settings.pushNotifications.toggle();
    await settings.pushNotifications.expectValue(true);
    await expect
      .poll(() => api.notifications.subscribeToNotificationsRequests.map(x => x.body))
      .toContainEqual(registration);

    await settings.pushNotifications.toggle();
    await settings.pushNotifications.expectValue(false);
    await expect
      .poll(() => api.notifications.unsubscribeFromNotificationsRequests.map(x => x.body))
      .toEqual([{ endpoint: PUSH_ENDPOINT }]);
  });

  test('changes what to be notified about and sends a test notification', async ({
    page,
    api,
    serviceWorker,
  }) => {
    await serviceWorker.fakePush({ subscribed: true });
    const settings = new UserSettingsPage(page);
    await settings.goto();
    await serviceWorker.waitForControl();

    await test.step('changes what to be notified about', async () => {
      for (const toggle of [
        settings.notifyOnPublish,
        settings.notifyOnStart,
        settings.notifyOnUpdate,
      ]) {
        await toggle.expectValue(true);
        await toggle.toggle();
        await toggle.expectValue(false);
      }

      await expect
        .poll(() => api.userSettings.updateUserSettingsRequests.map(x => x.body))
        .toEqual([
          { notifyOnEventPublish: false },
          { notifyOnEventStart: false },
          { notifyOnEventUpdated: false },
        ]);
    });

    await test.step('sends a test notification', async () => {
      await settings.sendTestNotification.click();

      await expect.poll(() => api.notifications.sendNotificationRequests.length).toBe(1);
    });
  });

  test('shows a pushed notification and opens its event on click', async ({
    page,
    serviceWorker,
  }) => {
    await serviceWorker.fakePush({ subscribed: true });
    await new PlayerEventsPage(page).goto();
    await serviceWorker.waitForControl();

    // On a busy machine Chromium now and then shows nothing for a push the worker has received,
    // so it is delivered again until a notification is there.
    await expect(async () => {
      if (!(await serviceWorker.notificationTitles()).length) await serviceWorker.deliverPush(push);
      await expect
        .poll(async () => [...new Set(await serviceWorker.notificationTitles())], { timeout: 3000 })
        .toEqual(['Minigolf again!']);
    }).toPass({ timeout: 20_000 });
    await serviceWorker.clickNotification();

    await expect(page).toHaveURL('/events/friday');
  });

  test('controls the app, offers a new version and switches to it', async ({
    page,
    serviceWorker,
  }) => {
    test.slow();
    const events = new PlayerEventsPage(page);
    const shell = new Shell(page);
    await events.goto();
    await serviceWorker.waitForControl();

    await test.step('keeps the app working after a reload', async () => {
      await page.reload();

      await expect(events.current).toHaveCount(1);
      expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    });

    await test.step('offers a new version and switches to it', async () => {
      await serviceWorker.reloadThroughWorker();
      await serviceWorker.publishNewVersion();

      // The app checks for updates when it becomes visible again. A busy machine can still be
      // installing the first version then, so the check is repeated until the update is offered.
      await expect(async () => {
        await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await shell.update.expectVisible();
      }).toPass({ timeout: 30_000 });
      const reloaded = page.waitForEvent('load');
      await shell.update.click();

      await reloaded;
      await expect(events.current).toHaveCount(1);
      await shell.update.expectVisible(false);
    });
  });
});
