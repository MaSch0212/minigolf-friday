# Test Safety Net Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Happy-path tests (backend integration, Jest unit, Playwright) that prove the app still works after the coming modernization.

**Architecture:** Integration tests stay MSTest + Testcontainers, SQLite only. Unit tests run through Angular's Jest builder. Playwright specs call page objects built from control harnesses shaped like `@awdlab/jig-playwright`, against a backend stubbed with goast-generated `ApiStubs`.

**Tech Stack:** .NET 8, MSTest, FluentAssertions, Testcontainers; Angular 18.1, Jest 29 (`@angular-devkit/build-angular:jest`); `@playwright/test` ^1.65, `playwright-easy-network-stub` ^7, `easy-network-stub` ^9; pnpm 9.2.0.

**Spec:** `docs/superpowers/specs/2026-12-04-test-safety-net-design.md`

## Global Constraints

- Branch `test-safety-net`. No push, no PR.
- No upgrades of anything the app ships with. No behavior or visual changes. App source edits: `data-testid` attributes only, plus test tooling config.
- Happy paths only. SQLite only.
- A real app bug found by a test is not fixed: mark the test expected to fail (`test.fail`, `it.failing`, `[Ignore("<reason>")]`) and report it.
- Jest code must move to Vitest easily: fakes via dependency injection, no `jest.mock`, no snapshots, only `jest.fn`, `jest.spyOn` and fake timers.
- Nothing under `e2e/specs` or `e2e/pages` mentions PrimeNG (`p-`, `.p-`, `primeng`, `Png`).
- `data-testid` format: `<area>-<thing>[-<action>]`, e.g. `maps-add`, `map-row`, `map-delete`.
- Prettier and `pnpm lint` stay clean in `src/client`; C# is formatted with `dotnet csharpier`.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Paths below are relative to the repo root; `client/` means `src/client/`, `inttest/` means `test/MinigolfFriday.IntegrationTests/`.

## Review Focus

- An API call nobody stubbed: the Playwright test must fail, not pass with a silent error toast. (Task 7)
- A broken service worker in the production build must not turn into skipped tests: the build target asserts the worker exists. (Task 12)
- Running on another day, machine locale or time zone: e2e fixes clock, locale and time zone; unit tests build dates from local components. (Tasks 4, 7)
- A dev server already listening on the test port: Playwright must not reuse it and test the wrong build. (Task 7)
- Fresh clone without generated API client: `pnpm e2e` and `pnpm test` must work after `pnpm install` as documented. (Task 13)

---

### Task 1: Integration tests on SQLite only

**Files:**
- Modify: `inttest/DatabaseProviderDataSourceAttribute.cs`, `inttest/Sut.cs`, `inttest/MinigolfFriday.IntegrationTests.csproj`, `Directory.Packages.props`

**Interfaces:**
- Produces: `[DatabaseProviderDataSource]` yields only `DatabaseProvider.Sqlite`; `Sut.CreateAsync(DatabaseProvider, bool getAdminToken = true)` unchanged.

- [ ] **Step 1:** Remove the PostgreSQL and MSSQL rows, container code, locks and queues from the attribute and `Sut`. `CreateContainerAsync` throws `ArgumentOutOfRangeException` for non-SQLite. Remove `Testcontainers.MsSql`, `Testcontainers.PostgreSql`, `Npgsql` and `Microsoft.Data.SqlClient` references from the test project; remove only those `PackageVersion` entries no other project references. Drop the network if nothing else uses it.
- [ ] **Step 2:** Run `pnpm test:integration`. Expected: 59 passed, 0 failed.
- [ ] **Step 3:** Commit `test: run integration tests on SQLite only`.

### Task 2: Integration tests for untested endpoints

**Files:**
- Create under `inttest/Endpoints/`: `Administration/Events/UpdateEventTests.cs`, `Administration/Events/Instances/PutEventInstancesTests.cs`, `Administration/Events/Instances/SetEventInstancesEditingTests.cs`, `Events/UpdatePlayerEventRegistrationsTests.cs`, `Events/PatchPlayerEventRegistrationsTests.cs`, `UserSettings/UserSettingsTests.cs`, `Notifications/NotificationTests.cs`, `WellKnownTests.cs`, `HealthTests.cs`

**Interfaces:**
- Consumes: `sut.User()/MinigolfMap()/Event()` builders, `user.CallApi(...)`, `sut.AppClient`, `sut.AppClient.SetRegistrationDeadline(eventId, deadline)`.
- `EventBuilder` dates start in 2020 (elapsed deadlines). Tests that register pass a future date and deadline.

- [ ] **Step 1:** Write the tests, each `[TestMethod] [DatabaseProviderDataSource]`, verifying through a follow-up GET:

| Test | Assertion |
|---|---|
| `UpdateEvent_Commit_PublishesEvent` | after `Commit = true`, a player sees the event in `GetPlayerEventsAsync` |
| `UpdateEvent_ExternalUri_IsStored` | `GetEventAsync` returns `ExternalUri == "https://example.com/event"` |
| `PutEventInstances_ReplacesGroups` | after build, moving a player to the other group is returned by `GetEventInstancesAsync` |
| `SetEventInstancesEditing_SetsAndClearsEditor` | `GetEventAsync` shows the admin as `UserIdEditingInstances`, then null |
| `UpdatePlayerEventRegistrations_WithFallback_Success` | `GetPlayerEventAsync` returns the registration with timeslot and fallback ids |
| `UpdatePlayerEventRegistrations_Remove_Success` | empty list leaves no registrations |
| `PatchPlayerEventRegistrations_AddAndRemove_Success` | admin adds then removes a player; admin `GetEventAsync` timeslot `PlayerIds` follows |
| `GetUserSettings_Default_Success` | defaults as returned for a fresh user |
| `UpdateUserSettings_Success` | changed flags and `SecondsToNotifyBeforeTimeslotStart = 300` are returned |
| `SubscribeToNotifications_Success` / `Unsubscribe..._Success` | `GetUserAsync` `HasPushSubscription` true, then false |
| `SendNotification_Success` | succeeds for a user without a subscription (no external push traffic) |
| `GetWellKnownConfiguration_Success` | `VapidPublicKey` equals the value in `IntegrationTests.Dockerfile`; no token |
| `Health_Success` | `GET {sut.AppBaseUrl}/healthz` is 200 with body `Healthy` |

- [ ] **Step 2:** Run `pnpm test:integration`. Expected: all pass. These test existing behavior, so prove each new file can fail by temporarily inverting one assertion once.
- [ ] **Step 3:** Commit `test: cover remaining endpoints`.

### Task 3: Integration tests for realtime events

**Files:**
- Create: `inttest/Realtime/RealtimeListener.cs`, `inttest/Realtime/RealtimeEventsTests.cs`
- Modify: test csproj and `Directory.Packages.props` (add `Microsoft.AspNetCore.SignalR.Client` 8.0.x)

**Interfaces:**
- Produces: `RealtimeListener.ConnectAsync(string baseUrl, string token, params string[] methods)` (`IAsyncDisposable`); `Task<JsonElement> NextAsync(string method)` with a 10 s timeout. Connects to `{baseUrl}/hubs/realtime-events`.

- [ ] **Step 1:** Write tests: admin receives `mapChanged` (`changeType` `created`) after creating a map; `userChanged` after creating a user; `eventChanged` after updating an event; a player receives `playerEventRegistrationChanged` after registering; `userSettingsChanged` after updating settings. Each asserts the id in the payload.
- [ ] **Step 2:** Run `pnpm test:integration`. Expected: all pass.
- [ ] **Step 3:** Commit `test: cover realtime events`.

### Task 4: Jest setup, utils, directives

**Files:**
- Delete: `client/jest.config.js`
- Modify: `client/package.json`, `client/angular.json` (test options only if needed), `client/tsconfig.spec.json`
- Create: `client/src/app/utils/*.spec.ts`, `client/src/app/directives/*.spec.ts`, `client/src/app/signalr-retry-policy.spec.ts`

**Interfaces:**
- Produces: `pnpm test` runs `ng test`. TestBed specs add `provideExperimentalZonelessChangeDetection()`.

- [ ] **Step 1:** Remove `jest-preset-angular`, `ts-jest`, `@ngneers/jest-config`, `@ngneers/jest-config-angular`; keep what the builder needs (`jest`, `jest-environment-jsdom`, `@types/jest`) as explicit dev dependencies.
- [ ] **Step 2:** Write one spec per util file with a case per exported function (hosts: `signal`, `ngrx`, `angular`, `rxjs` utils run in an injection context). Date cases use local-component dates, e.g. `roundToNextHour(new Date(2030, 5, 14, 17, 20))` is 18:00; `timeToString(createTime(7, 5))` and `parseTime` round-trip. `SignalrRetryPolicy`: assert its delay sequence as coded.
- [ ] **Step 3:** Directive specs with an inline host component: `[formControlErrors]` shows the translated `validation_required`; `(enterPressed)` emits on `Enter` and `NumpadEnter`; `[resetNgModel]` rewrites the model value into the value accessor when the observable emits.
- [ ] **Step 4:** Run `pnpm test`. Expected: all suites pass. Run `pnpm lint` and `pnpm build`. Expected: clean.
- [ ] **Step 5:** Commit `test: set up jest and cover utils and directives`.

### Task 5: Unit tests for state

**Files:**
- Create: `client/src/app/+state/<slice>/<slice>.reducer.spec.ts`, `.selectors.spec.ts`, `.effects.spec.ts`, `.utils.spec.ts` for `app`, `events`, `maps`, `player-events`, `user-settings`, `users`; `client/src/app/+state/action-state.spec.ts`; `client/src/testing/{data.ts,state.ts}`

**Interfaces:**
- Produces in `src/testing/state.ts`: `setupState(providers: Provider[]): Store` (zoneless TestBed with `provideStore`, `provideEffects`) and `okResponse<T>(body: T)`. In `data.ts`: `aUser`, `aMap`, `anEvent`, `aTimeslot`, `aPlayerEvent` with partial overrides.

- [ ] **Step 1:** Reducers: every `on(...)` and every http action's start and success in every slice has a case asserting the resulting state through the slice's selectors. Selectors with derivation get a case each.
- [ ] **Step 2:** Effects: for every effect, dispatch the trigger through the real store with a faked API service, assert the API was called with the expected request and the resulting state or emitted action. Realtime-driven effects use a fake `RealtimeEventsService` made of `Subject`s, e.g. `mapChanged` `{mapId, changeType: 'created'}` loads that map; `'deleted'` removes it.
- [ ] **Step 3:** Run `pnpm test`. Expected: pass.
- [ ] **Step 4:** Commit `test: cover ngrx state`.

### Task 6: Unit tests for services

**Files:**
- Create: `client/src/app/services/*.spec.ts` for every service, plus `storage.spec.ts`

- [ ] **Step 1:** Cases:
  - `AuthService`: stored token valid for more than 15 min is used; stored login token signs in; `signIn` returns `'success'` and persists, `'invalid-token'` on 401; token is refreshed 60 s before expiry (fake timers); `signOut` runs before-sign-out actions, clears storage, navigates to `/login`.
  - `AuthGuard`: allows a player; allows an admin on admin routes; redirects to `/login?returnUrl=` when signed out and to `/unauthorized` for a player on admin routes.
  - `AuthInterceptor`: adds `Authorization: Bearer <token>`; leaves `api/auth/token` alone.
  - `storage`, `ThemeService` (sets theme link href, body `dark` class, persists), `TranslateService` (loads `en` and `de`, persists language, display names), `WellKnownService` (emits the VAPID key).
  - `RealtimeEventsService`: with a faked `HubConnectionBuilder.prototype.build`, connects when signed in, forwards each of the eleven events to its emitter, disconnects on sign out.
  - `WebPushService` with a fake `SwPush` and `Notification`: `enable` requests a subscription with the VAPID key and registers it; `disable` unsubscribes; sign out unregisters.
  - `UpdateService` with a fake `SwUpdate`: `VERSION_READY` sets `newVersionAvailable`; checks for update on reconnect.
  - `Logger`: writes enabled levels only.
- [ ] **Step 2:** Run `pnpm test`. Expected: pass.
- [ ] **Step 3:** Commit `test: cover services`.

### Task 7: Playwright foundation and auth journey

**Files:**
- Create: `client/playwright.config.ts`, `client/playwright.serve.config.ts`, `client/e2e/tsconfig.json`, `client/e2e/server/static-server.mjs`, `client/e2e/fixtures/{test.ts,data.ts,realtime.ts}`, `client/e2e/controls/index.ts`, `client/e2e/controls/primeng/{harness,button,input,spinner}.ts`, `client/e2e/pages/login.page.ts`, `client/e2e/specs/{fixtures,auth}.spec.ts`
- Modify: `client/package.json`, `client/.gitignore`, `client/tools/openapi-gen.ts` (only if stubs do not compile), login and user-settings templates (`data-testid`)

**Interfaces:**
- Scripts: `e2e` = `playwright test`, `e2e:serve` = `playwright test -c playwright.serve.config.ts`.
- Build target: `ng build && node e2e/server/static-server.mjs 4310` (SPA fallback, `cache-control: no-store`). Serve target: `ng serve --port 4311`. Both `reuseExistingServer: false`. Chromium only, `locale: 'en-US'`, `timezoneId: 'Europe/Berlin'`, `testIdAttribute` default.
- `test.ts` exports `test`, `expect`, `NOW = new Date('2030-06-14T10:00:00+02:00')` and fixtures: `api: ApiStubs` (from `src/app/api/stubs`, `rememberRequests: true`, installed on the context for `/api/` and `/.well-known` only, auto), `realtime: FakeRealtime` (auto), `signIn(user?: Partial<ApiUser>): Promise<ApiUser>` (seeds `access_token_info`, `login_token`; default roles `['player','admin']`), option `expectServiceWorker: boolean` (true in build config). Always seeds `lang=en`, `has_configured_push=true`, and stubs `.well-known`. Clock: `page.clock.setFixedTime(NOW)`.
- `data.ts`: `aUser`, `aMap`, `anEvent`, `aTimeslot`, `aPlayerEvent` returning generated `Api*` models.
- `realtime.ts`: `FakeRealtime { connected(): Promise<void>; send(target: string, payload: object): Promise<void> }`; stubs `POST /hubs/realtime-events/negotiate` (WebSockets, `negotiateVersion: 1`) and uses `routeWebSocket`; answers the handshake with `{}\x1e`.
- Harnesses: `PngHarness(locator)` with `click, hover, focus, blur, press, expectVisible, expectAttached, expectText, expectDisabled, expectReadonly, expectInvalid, expectRequired`; `PngButtonHarness`; `PngInputHarness` (`fill, clear, expectValue`); `PngSpinnerHarness`. `controls/index.ts` re-exports as `Harness`, `ButtonHarness`, `InputHarness`, `SpinnerHarness`. Later tasks add harnesses the same way.

- [ ] **Step 1:** Add dev dependencies. `playwright-easy-network-stub` has a `postinstall` that downloads all browsers: list it in `pnpm.neverBuiltDependencies`. Install Chromium with `pnpm exec playwright install chromium`.
- [ ] **Step 2:** Run `pnpm run openapi` and type-check with `pnpm exec tsc -p e2e/tsconfig.json --noEmit`. If the stubs fail against `easy-network-stub` 9, upgrade `@goast/core` and `@goast/typescript`, regenerate, and require `pnpm build` and `pnpm test` to pass.
- [ ] **Step 3:** Write `fixtures.spec.ts`: `an api call without a stub fails the test` (marked `test.fail`, performs `fetch('/api/not-stubbed')`) and `a stubbed call is answered`. Both must behave as stated on both targets.
- [ ] **Step 4:** Write `auth.spec.ts`: sign in with password lands on `/events` and sends `{ loginToken }`; `returnUrl` is honored (`/manage/maps`); reload stays signed in; sign out from settings lands on `/login`.
- [ ] **Step 5:** Run `pnpm e2e` and `pnpm e2e:serve`. Expected: pass on both.
- [ ] **Step 6:** Commit `test: set up playwright with stubbed backend`.

### Task 8: Maps and users journeys

**Files:**
- Create: `client/e2e/controls/primeng/{dialog,confirm-dialog,checkbox,list-box,popover,toast}.ts`, `client/e2e/pages/{maps,users}.page.ts`, `client/e2e/specs/{maps,users}.spec.ts`
- Modify: maps and users templates (`data-testid`)

**Interfaces:**
- `PngDialogHarness` (`expectOpened, title, content, footerButtons, close`), `PngConfirmDialogHarness extends PngDialogHarness` (`accept()`), `PngCheckboxHarness` (`toggle, expectValue`), `PngListBoxHarness` (`item, expectItemsCount, clickItemByText`), `PngPopoverHarness` (`content, expectOpened`), `PngToastHostHarness(page)`.

- [ ] **Step 1:** `maps.spec.ts`: lists maps; filter narrows the list; add sends `{ name: 'Castle' }` and shows it; edit sends the new name; delete after confirmation calls delete and removes the row.
- [ ] **Step 2:** `users.spec.ts`: list with admin and player counts; filter; add with roles and preferences (assert request body) and see the welcome dialog if the app opens it; edit alias, roles, avoid and prefer; show login token; open welcome dialog; delete with confirmation; send a push from the push dialog.
- [ ] **Step 3:** Run both targets. Expected: pass.
- [ ] **Step 4:** Commit `test: cover maps and users journeys`.

### Task 9: Player events and user settings journeys

**Files:**
- Create: `client/e2e/controls/primeng/{select,switch,card}.ts`, `client/e2e/pages/{player-events,player-event-details,user-settings}.page.ts`, `client/e2e/specs/{player-events,user-settings}.spec.ts`
- Modify: player-events and user-settings templates (`data-testid`)

**Interfaces:**
- `PngSelectHarness` (`open, close, clickItemByText, expectSelectedItemText`), `PngSwitchHarness` (`toggle, expectValue, expectDisabled`).

- [ ] **Step 1:** `player-events.spec.ts`: current and past lists relative to `NOW`; open details; register for a timeslot with a fallback (assert request body); change; unregister; after start see own group code, map and player count; open external link (assert popup URL).
- [ ] **Step 2:** `user-settings.spec.ts`: switch language to Deutsch and back, persisted over reload; switch theme (body has class `dark`); shows settings; sign out. Push-dependent settings belong to Task 12.
- [ ] **Step 3:** Run both targets. Expected: pass.
- [ ] **Step 4:** Commit `test: cover player journeys`.

### Task 10: Event administration journeys

**Files:**
- Create: `client/e2e/controls/primeng/{date-picker,accordion}.ts` (as the templates require), `client/e2e/pages/{events,event-details,event-timeslot}.page.ts`, dialog page objects beside them, `client/e2e/specs/{event-list,event-details,event-timeslot,event-groups}.spec.ts`
- Modify: events templates (`data-testid`)

**Interfaces:**
- `PngCalendarHarness` exported as `CalendarHarness`; time-only and date entry via typed input, difference to jig noted in its doc comment.

- [ ] **Step 1:** Cases, each asserting the request sent and the visible result: list with staged marker; create event; delete event; add, edit, delete timeslot; add and delete preconfigured group; add and remove player in a group; add and remove registered player; publish (`{ commit: true }`); build groups; edit groups (move and remove a player, save, editing flag set and cleared); start; add and open external link.
- [ ] **Step 2:** Run both targets. Expected: pass.
- [ ] **Step 3:** Commit `test: cover event administration journeys`.

### Task 11: Navigation and realtime journeys

**Files:**
- Create: `client/e2e/controls/primeng/menu.ts`, `client/e2e/pages/shell.page.ts`, `client/e2e/specs/{navigation,realtime}.spec.ts`

- [ ] **Step 1:** `navigation.spec.ts`: admin menu reaches events, maps, users, settings; player header reaches home and settings; player is sent to `/unauthorized` for `/manage/maps`.
- [ ] **Step 2:** `realtime.spec.ts`: `mapChanged` `created` makes a new map appear in the open list without reload; `playerEventTimeslotRegistrationChanged` or `playerEventRegistrationChanged` updates an open player event.
- [ ] **Step 3:** Run both targets. Expected: pass.
- [ ] **Step 4:** Commit `test: cover navigation and realtime`.

### Task 12: Service worker journeys

**Files:**
- Create: `client/e2e/fixtures/service-worker.ts`, `client/e2e/specs/service-worker.spec.ts`

**Interfaces:**
- `test.ts` gains `serviceWorker: ServiceWorkerControl` with `isAvailable()` (`GET /ngsw.json` returns JSON), `waitForControl()` (45 s; reload once), `fakePush()` (init script replacing `PushManager.prototype.subscribe/getSubscription`, grants `notifications`), `deliverPush(payload)` (CDP `ServiceWorker.deliverPushMessage`), `publishNewVersion()` (`context.route` on `ngsw.json` changing `appData` and `timestamp`; if not intercepted, do it in the static server).

- [ ] **Step 1:** Add test `the production build ships a service worker`: when `expectServiceWorker`, assert `isAvailable()` is true. All other tests here and in `user-settings.spec.ts` that need a worker call `test.skip(!(await serviceWorker.isAvailable()), 'no service worker')`.
- [ ] **Step 2:** Cases: controlled after reload with stubs still answering; accepting the notification prompt sends the subscribe request; toggling notification settings sends `UpdateUserSettings` bodies; push toggle off unsubscribes; send test notification; delivered push shows a notification with its title; notification click performs its action (dispatch `notificationclick` inside the worker; if not automatable, `test.fixme` with the reason and report it); new version shows the update button and clicking it reloads into the new version.
- [ ] **Step 3:** Run `pnpm e2e`: all pass. Run `pnpm e2e:serve`: worker tests reported skipped, rest pass.
- [ ] **Step 4:** Commit `test: cover service worker journeys`.

### Task 13: CI, docs, full verification

**Files:**
- Modify: `.github/workflows/build-and-test.yml`, `README.md`, `.vscode/tasks.json` (only if a test task fits the existing pattern)

- [ ] **Step 1:** In CI, after "Lint client": `pnpm test`, `pnpm exec playwright install --with-deps chromium`, `pnpm e2e` (all in `src/client`); upload `src/client/playwright-report` on failure; raise `timeout-minutes` to 20.
- [ ] **Step 2:** README gets a "Tests" section with the four commands and the one-time browser install.
- [ ] **Step 3:** Verify from a clean state: clone the branch into the scratchpad, `pnpm install`, then `pnpm test:integration`, `pnpm test`, `pnpm e2e`, `pnpm e2e:serve`. Expected: all pass. Check `grep -rniE "primeng|\.p-|<p-|Png" src/client/e2e/specs src/client/e2e/pages` finds nothing, and walk the spec's journey table: every entry has a test.
- [ ] **Step 4:** Commit `ci: run unit and e2e tests`.
