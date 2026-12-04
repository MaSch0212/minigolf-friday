import { provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { BehaviorSubject, of } from 'rxjs';

import { AuthService } from './auth.service';
import { TranslateService } from './translate.service';
import { WellKnownService } from './well-known.service';
import { aUser } from '../../testing/data';
import { settle } from '../../testing/state';
import { NotificationsService } from '../api/services';
import { User } from '../models/parsed-models';

describe('WebPushService', () => {
  const subscription = {
    endpoint: 'https://push.example/1',
    getKey: () => new Uint8Array([104, 105]).buffer,
  } as unknown as PushSubscription;

  beforeEach(() => {
    localStorage.clear();
    // The service reads window.Notification when its module is loaded, hence the dynamic import.
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: { permission: 'granted', requestPermission: async () => 'granted' },
    });
  });

  async function setup(initial: PushSubscription | null) {
    const { WebPushService } = await import('./web-push.service');
    const current = new BehaviorSubject<PushSubscription | null>(initial);
    const swPush = {
      isEnabled: true,
      subscription: current,
      requestSubscription: jest.fn(async () => {
        current.next(subscription);
        return subscription;
      }),
      unsubscribe: jest.fn(async () => current.next(null)),
    };
    const api = {
      subscribeToNotifications: jest.fn(async () => ({ ok: true })),
      unsubscribeFromNotifications: jest.fn(async () => ({ ok: true })),
    };
    let beforeSignOut: () => Promise<void> = async () => {};
    const auth = {
      user: signal<User | undefined>(aUser()),
      isAuthorized: signal(true),
      onBeforeSignOut: (action: () => Promise<void>) => {
        beforeSignOut = action;
        return { unsubscribe() {} };
      },
    };
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: SwPush, useValue: swPush },
        { provide: NotificationsService, useValue: api },
        { provide: AuthService, useValue: auth },
        { provide: TranslateService, useValue: { language: signal('en') } },
        { provide: WellKnownService, useValue: { wellKnown$: of({ vapidPublicKey: 'vapid' }) } },
      ],
    });
    const service = TestBed.inject(WebPushService);
    const flush = async () => {
      TestBed.flushEffects();
      await settle();
    };
    await flush();
    return { service, swPush, api, flush, signOut: () => beforeSignOut() };
  }

  const registration = {
    body: { lang: 'en', endpoint: 'https://push.example/1', p256DH: 'aGk=', auth: 'aGk=' },
  };

  it('subscribes with the VAPID key and registers the subscription', async () => {
    const { service, swPush, api, flush } = await setup(null);

    await expect(service.enable()).resolves.toBe(true);
    await flush();

    expect(swPush.requestSubscription).toHaveBeenCalledWith({ serverPublicKey: 'vapid' });
    expect(api.subscribeToNotifications).toHaveBeenCalledWith(registration);
    expect(service.notificationsEnabled()).toBe(true);
  });

  it('unsubscribes and tells the server', async () => {
    const { service, swPush, api, flush } = await setup(subscription);

    await service.disable();
    await flush();

    expect(swPush.unsubscribe).toHaveBeenCalled();
    expect(api.unsubscribeFromNotifications).toHaveBeenCalledWith({
      body: { endpoint: 'https://push.example/1' },
    });
  });

  it('unregisters on sign out but keeps the browser subscription', async () => {
    const { swPush, api, signOut } = await setup(subscription);

    await signOut();

    expect(api.unsubscribeFromNotifications).toHaveBeenCalled();
    expect(swPush.unsubscribe).not.toHaveBeenCalled();
  });
});
