import { BrowserContext, WebSocketRoute } from '@playwright/test';

const SEPARATOR = '\x1e';

/** Stands in for the SignalR hub, which is not part of the OpenAPI document. */
export class FakeRealtime {
  private _socket?: WebSocketRoute;
  private _connected!: () => void;
  private readonly _connection = new Promise<void>(resolve => (this._connected = resolve));

  public async install(context: BrowserContext): Promise<void> {
    await context.route(/\/hubs\/realtime-events\/negotiate/, route =>
      route.fulfill({
        json: {
          negotiateVersion: 1,
          connectionId: 'connection',
          connectionToken: 'token',
          availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
        },
      })
    );
    await context.routeWebSocket(/\/hubs\/realtime-events/, socket => {
      socket.onMessage(message => {
        if (String(message).includes('"protocol"')) {
          socket.send('{}' + SEPARATOR);
          this._socket = socket;
          this._connected();
        }
      });
    });
  }

  /** Resolves once the app has connected to the hub. */
  public connected(): Promise<void> {
    return this._connection;
  }

  /** Pushes an event to the app, as the server would. */
  public async send(target: string, payload: object): Promise<void> {
    await this.connected();
    this._socket?.send(JSON.stringify({ type: 1, target, arguments: [payload] }) + SEPARATOR);
  }
}
