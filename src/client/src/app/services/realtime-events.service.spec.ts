import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';

import { AuthService } from './auth.service';
import { RealtimeEventsService } from './realtime-events.service';
import { settle } from '../../testing/state';

const EVENTS = [
  'userChanged',
  'mapChanged',
  'eventChanged',
  'eventTimeslotChanged',
  'eventInstancesChanged',
  'eventInstancesEditorChanged',
  'eventPreconfigurationChanged',
  'playerEventChanged',
  'playerEventRegistrationChanged',
  'userSettingsChanged',
  'playerEventTimeslotRegistrationChanged',
] as const;

describe('RealtimeEventsService', () => {
  afterEach(() => vi.restoreAllMocks());

  async function setup() {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const handlers = new Map<string, (event: object) => void>();
    const connection = {
      state: HubConnectionState.Disconnected,
      on: (name: string, handler: (event: object) => void) => handlers.set(name, handler),
      onreconnecting: vi.fn(),
      onreconnected: vi.fn(),
      onclose: vi.fn(),
      start: vi.fn(async () => {
        connection.state = HubConnectionState.Connected;
      }),
      stop: vi.fn(async () => {}),
    };
    vi.spyOn(HubConnectionBuilder.prototype, 'build').mockReturnValue(
      connection as unknown as HubConnection
    );
    const token = signal<object | null>({ token: 'jwt' });
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthService, useValue: { token, ensureTokenNotExpired: async () => {} } },
      ],
    });
    const service = TestBed.inject(RealtimeEventsService);
    const flush = async () => {
      TestBed.tick();
      await settle();
    };
    await flush();
    return { service, connection, handlers, token, flush };
  }

  it('connects when signed in', async () => {
    const { service, connection } = await setup();

    expect(connection.start).toHaveBeenCalledTimes(1);
    expect(service.isConnected()).toBe(true);
  });

  it.each(EVENTS)('forwards %s', async name => {
    const { service, handlers } = await setup();
    const received: unknown[] = [];
    service[name].subscribe((x: unknown) => received.push(x));

    handlers.get(name)?.({ eventId: 'e1' });

    expect(received).toEqual([{ eventId: 'e1' }]);
  });

  it('disconnects on sign out', async () => {
    const { connection, token, flush } = await setup();

    token.set(null);
    await flush();

    expect(connection.stop).toHaveBeenCalled();
  });
});
