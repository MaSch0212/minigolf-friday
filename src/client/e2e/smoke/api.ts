import { APIRequestContext, APIResponse, expect } from '@playwright/test';

import { ADMIN_LOGIN_TOKEN } from './address';
import type {
  ApiCreateUserResponse,
  ApiEvent,
  ApiEventTimeslotRegistration,
  ApiGetEventResponse,
  ApiGetTokenResponse,
} from '../../src/app/api/models';

/** The parts of the server's API the smoke test uses to do the bulk of the work. */
export class SmokeApi {
  private constructor(
    private readonly request: APIRequestContext,
    private readonly adminToken: string
  ) {}

  public static async signedInAsAdmin(request: APIRequestContext) {
    return new SmokeApi(request, await SmokeApi.token(request, ADMIN_LOGIN_TOKEN));
  }

  public async createPlayer(alias: string) {
    const response = await this.request.post('/api/administration/users', {
      headers: bearer(this.adminToken),
      data: { alias, roles: ['player'], playerPreferences: { avoid: [], prefer: [] } },
    });
    return (await json<ApiCreateUserResponse>(response)).user.id;
  }

  public async loginTokenOf(userId: string) {
    const response = await this.request.get(`/api/administration/users/${userId}/loginToken`, {
      headers: bearer(this.adminToken),
    });
    return (await json<{ loginToken: string }>(response)).loginToken;
  }

  public async register(
    loginToken: string,
    eventId: string,
    timeslotRegistrations: ApiEventTimeslotRegistration[]
  ) {
    const response = await this.request.post(`/api/events/${eventId}/registrations`, {
      headers: bearer(await SmokeApi.token(this.request, loginToken)),
      data: { timeslotRegistrations },
    });
    await expectOk(response);
  }

  public async event(eventId: string): Promise<ApiEvent> {
    const response = await this.request.get(`/api/administration/events/${eventId}`, {
      headers: bearer(this.adminToken),
    });
    return (await json<ApiGetEventResponse>(response)).event;
  }

  private static async token(request: APIRequestContext, loginToken: string) {
    const response = await request.post('/api/auth/token', { data: { loginToken } });
    return (await json<ApiGetTokenResponse>(response)).token;
  }
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

async function expectOk(response: APIResponse) {
  expect(response.ok(), `${response.status()} ${response.url()} ${await response.text()}`).toBe(
    true
  );
}

async function json<T>(response: APIResponse) {
  await expectOk(response);
  return (await response.json()) as T;
}
