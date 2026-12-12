# Test safety net before modernization

## Intent

The app will be modernized in later sessions: newer .NET, Node, Angular and packages, a
`mise.toml` so contributors can run `mise install`, and a move from PrimeNG (newest versions
are no longer free) to [jig](https://jig.awdlab.dev) by awdlab. Before that, tests have to
show that what users expect today still works. This work adds only those tests.

## Goals

- Jest unit tests for the frontend's logic, written so they can move to Vitest with the Angular upgrade.
- Playwright tests for every user journey, against a fully stubbed backend, using
  `playwright-easy-network-stub` and goast-generated stub classes.
- PrimeNG knowledge isolated in control harnesses whose API follows `@awdlab/jig-playwright`.
- Backend integration tests that pass and cover the endpoints that have no test yet.
- All of it running in CI.

## Non-goals

- Upgrading anything the app ships with, adding `mise.toml`, or migrating to jig.
- Vitest. It follows the Angular upgrade.
- Error paths, edge cases, coverage thresholds. Happy paths only.
- PostgreSQL and MSSQL. Only SQLite is used, so only SQLite is tested. The app keeps its
  provider support; removing it is not part of this work.
- Delivery through a real push service, the browser's own permission prompt and how the
  operating system displays a notification. Tests fake these edges.

## Anti-goals

- Specs that contain PrimeNG selectors or component classes.
- Changes to app behavior or looks to make testing easier.

## Current state

- No frontend spec files. Jest is configured (`jest.config.js`, `ng test`) but unused.
- `src/client/tools/openapi-gen.ts` already runs goast's `TypeScriptEasyNetworkStubsGenerator`
  into `src/app/api/stubs`. Nothing uses the output yet. The input `openapi.yml` is produced
  by building the host project.
- Integration tests (MSTest, Testcontainers) pass on SQLite: 59/59. The PostgreSQL variants
  fail on this machine with `exec format error` from the local `postgres:14` image.

## Approaches

### Unit tests

| Approach | Trade-off |
|---|---|
| **Jest through Angular 18's `@angular-devkit/build-angular:jest` builder (chosen)** | Already configured in `angular.json`, compiles like the app does. The builder is experimental in Angular 18. Later migration to Vitest. |
| Plain Vitest 3 + jsdom | Logic tests work, but template bindings to signal inputs fail (`NG0303`). Vitest 4 also wants a newer Vite than Angular 18 ships. |
| Vitest with the AnalogJS Angular plugin | Another version-pinned plugin to migrate. |
| Angular's built-in Vitest builder | Needs a newer Angular, so it would require upgrading before tests exist. |

Checked with a throwaway spike on a copy of the client: an ngrx effect test and a directive
test passed under `ng test`; under plain Vitest 3.2 the directive test failed.

### Surviving the jig migration

| Approach | Trade-off |
|---|---|
| **Page objects over control harnesses (chosen)** | Migration swaps the harness implementations; specs and most page objects stay. |
| Role/text locators directly in specs | Less code now, every spec is rewritten later. |

Even with harnesses, the user expects substantial rework of the Playwright tests during the
migration. The layering limits it; it does not remove it.

## Design

### Unit tests (Jest)

- Specs live next to their source as `*.spec.ts`. `pnpm test` runs `ng test`.
- Covered: reducers, selectors, state utils and effects of every `+state` slice; services
  (auth, auth guard, auth interceptor, storage, theme, translate, realtime events, web push,
  update, well-known); `utils/`; directives; the SignalR retry policy.
- Effects and services run through `TestBed` with faked API services and browser APIs.
- Easy to move to Vitest: fakes are provided through dependency injection, no `jest.mock` of
  modules, no snapshot tests, and `jest.*` calls limited to what has a `vi.*` twin
  (`fn`, `spyOn`, fake timers).
- `jest.config.js` and the Jest packages the builder does not use are removed.

### Playwright

Layout under `src/client/e2e/`:

| Folder | Contents | Knows about PrimeNG |
|---|---|---|
| `specs/` | Journeys, written in user terms | no |
| `pages/` | Page and dialog objects composed from harnesses | no |
| `controls/` | `index.ts` exports neutral names (`SelectHarness`, ...) | only the re-export |
| `controls/primeng/` | `PngSelectHarness`, ... | yes |
| `fixtures/` | Stub setup, auth seeding, test data builders, fake SignalR hub | no |

Harness API, copied from `@awdlab/jig-playwright` so that `controls/index.ts` can later
re-export the `Jig*Harness` classes:

- Base `Harness(locator)`: `locator`, `page`, `click`, `hover`, `focus`, `blur`, `press`,
  `expectVisible`, `expectAttached`, `expectText`, `expectDisabled`, `expectReadonly`,
  `expectInvalid`, `expectRequired`.
- Button, Input (`fill`, `clear`, `expectValue`), InputField (`label`, `expectLabel`),
  Switch and Checkbox (`toggle`, `expectValue`), Select (`open`, `close`, `clickItemByText`,
  `expectSelectedItemText`), ListBox (`item`, `expectItemsCount`), Dialog (`expectOpened`,
  `title`, `content`, `footerButtons`, `close`), Popover (`content`, `expectOpened`),
  Menu (`expectOpened`, `getItemByLabel`), Calendar, Accordion, Message, Toast and ToastHost,
  Spinner, Tooltip.
- Only methods a spec needs are implemented. Where PrimeNG needs something jig has no
  counterpart for (confirm dialog, time-only input), the harness is shaped like the nearest
  jig one and the difference is noted in its doc comment.

Locating: `data-testid` attributes are added to templates, on the control's host element or on
list rows. This is the only change to app source besides what testing tooling requires. Text
assertions use the English translations.

Backend stubbing:

- Stub classes come from the goast generator; specs call `stubGetMaps(...)` and friends with
  typed responses. No hand-written route stubs for endpoints that are in the OpenAPI document.
- An API call without a stub fails the test.
- SignalR is not in the OpenAPI document, so a small fixture fakes negotiate and the
  WebSocket and can push realtime events.
- Language is fixed to English; locale, time zone and clock are fixed so dates are stable.

Run: the suite works against both targets, chosen by configuration. Chromium only.

- Production build (default, and what CI runs): built and served statically on `localhost`, so
  the service worker is active, as it is for users.
- `ng serve` (without HTTPS, on its own port): for quick local work. It has no service worker,
  so tests that need one detect that and are skipped, including push-dependent settings tests.

Service worker, checked with a throwaway spike on a production build:

- Requests made through the service worker (`/api`, `/.well-known`) are still intercepted by
  `context.route`, so the same stubs work.
- Push subscription works with `PushManager` faked in an init script; the app then sends its
  subscribe request to the stubbed backend.
- A push message delivered through Chrome DevTools Protocol
  (`ServiceWorker.deliverPushMessage`) shows a notification.
- Serving a changed `ngsw.json` makes the app's update button appear.
- Not yet checked: what happens on notification click. It is tried during implementation and
  reported if it cannot be automated.

Journeys:

| Area | Happy paths |
|---|---|
| Auth | Sign in with password, return to the requested page, stay signed in after reload, sign out |
| Player events | Current and past lists; details; register with fallback timeslot, change, unregister; see own group after start; external link |
| User settings | Change language and theme; change notification settings; enable push; send a test notification; sign out |
| Service worker | App controlled by the worker after reload; push subscription registered; delivered push shows a notification; notification click; new version shows the update button and applies it |
| Maps | List, filter, add, edit, delete with confirmation |
| Users | List, filter, add, edit roles and preferences, show login token and welcome dialog, delete, send push from the push dialog |
| Event admin | List, create, delete; timeslot add, edit, delete; preconfigured groups and players; add and remove registered players; publish; build and edit groups; start; external link |
| Navigation | Admin menu and player header reach each page |
| Realtime | A change pushed by the server appears without reload (map list, player event registration) |

### Backend integration tests

- `DatabaseProviderDataSource` yields SQLite only. PostgreSQL and MSSQL container setup and
  their Testcontainers packages are removed from the test project. The data-source attribute
  stays, so a provider can be added back.
- New happy-path tests: update event; save event instances; set instance editing; update and
  patch player registrations; get and update user settings; subscribe, unsubscribe and send
  notification (without contacting a real push service); well-known configuration; health
  check; realtime events received over SignalR for representative changes.
- Existing tests are fixed where they fail.

### CI

The workflow gains steps for unit tests, Playwright browser installation and Playwright tests,
after the server build that produces `openapi.yml`. The Playwright report is uploaded when a
run fails.

## Done when

- `pnpm test`, `pnpm e2e` and `pnpm e2e:serve` (in `src/client`) and `pnpm test:integration` (root) pass locally.
- No file under `e2e/specs` or `e2e/pages` refers to PrimeNG.
- Every journey in the table has a test.
- A real bug found by a test is reported, not silently fixed. The test is marked expected to
  fail until a decision is made.

## Left to the builder

- Exact package versions, picked to install cleanly on Angular 18.
- If the stubs from the current goast version do not compile against current
  `easy-network-stub`, upgrade the `@goast/*` dev dependencies and keep the app build green.
- File granularity of specs and page objects, test data builders, the exact SignalR fake.
