# AGENTS.md

Minigolf Friday manages weekly minigolf events: players register for timeslots, admins build the
groups, and everyone gets realtime updates and push notifications. An ASP.NET Core server and an
Angular PWA ship together in one Docker image.

Setup, run, test and build commands are in [README.md](README.md).

## Layout

| Path                                   | Content                                                       |
| -------------------------------------- | ------------------------------------------------------------- |
| `src/server/host`                      | ASP.NET Core app (.NET 10): endpoints, services, mappers, hub |
| `src/server/domain`                    | Models, options, realtime and push payloads                   |
| `src/server/data`                      | EF Core `DatabaseContext` and entities                        |
| `src/server/migrations/sqlite`         | EF Core migrations (SQLite is the only database)              |
| `src/client`                           | Angular 22 app: jig, NgRx, Tailwind 4, service worker         |
| `src/client/e2e`                       | Playwright: stubbed specs, page objects, controls, smoke test |
| `src/scripts`                          | Node scripts behind the root `pnpm` commands                  |
| `test/MinigolfFriday.IntegrationTests` | MSTest against the server running in a container              |
| `docs/superpowers`                     | Design documents and plans of past work                       |

## Workflow

- The modernization of the app happens on the `next` branch. CI runs for pushes to `main` and
  for pull requests into `main` or `next`; only `main` publishes the Docker image and triggers the deployment.
- Patch and minor updates from Dependabot merge by themselves when CI is green. Such a merge
  starts no run on `main`; a nightly run deploys `main` if it changed since the last deployment.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `test:`, `build!:`, ...).
- The root and `src/client` are two separate pnpm installs with their own lockfiles.

## Checks

Run what covers your change. CI runs all of it.

| Changed               | Commands                                                             |
| --------------------- | -------------------------------------------------------------------- |
| Server                | `pnpm server:build`, `pnpm test:integration` (root, needs Docker)    |
| Client                | `pnpm lint`, `pnpm test`, `pnpm e2e`, `pnpm build` (in `src/client`) |
| End-to-end test code  | `pnpm exec tsc -p e2e/tsconfig.json`, `pnpm e2e` (in `src/client`)   |
| Docker image, startup | `pnpm build` (root), then `pnpm e2e:smoke` (in `src/client`, ~3 min) |

`pnpm e2e:serve` is the quicker loop while working, but skips the service worker tests.

## Generated files

Never edit or commit these:

- `src/server/host/openapi.yml`, written by every server build
- `test/MinigolfFriday.IntegrationTests/Api/MinigolfFridayClient.cs`, written by every server
  build (`MinigolfFridayClient.Partial.cs` next to it is hand written)
- `src/client/src/app/api`, written by `pnpm openapi` from `openapi.yml`

The API is code first: change the endpoints, then regenerate. A server build also builds the
`masch0212/minigolf-friday:intttest` image the integration tests run. A failure of that Docker
step does not fail the build, so check that Docker is running before trusting test results.

## Server conventions

- Endpoints are FastEndpoints classes, one per file under `host/Endpoints`, together with their
  request and response records and validator. Routes get their prefix from a `Group` class.
- XML doc comments and `[property: Required]` on the records end up in the OpenAPI document and
  therefore in both generated clients. The class name without `Endpoint` is the operation id.
- Ids leave the server as Sqids strings: encode and decode with `IIdService`, validate with
  `ValidSqid`. Never expose database ids.
- Errors are declared in `Endpoints/EndpointErrors.cs`, announced with `ProducesError` and sent
  with `SendErrorAsync`.
- An endpoint that changes data sends the matching realtime event through
  `IRealtimeEventsService`; the client relies on it to stay up to date.
- `[GenerateAutoInterface]` generates the service interfaces; don't write them by hand. New
  services and mappers are registered in `Program.cs`.
- Endpoints in a `.Dev.` namespace are anonymous and exist only with `ENABLE_DEV_ENDPOINTS=true`.
  The integration tests use them to reset the database. Never enable them in production.
- Schema changes need a migration: `pnpm migrations:add <Name>`.
- NuGet versions are set centrally in `Directory.Packages.props`.
- Format the files you change with `dotnet csharpier format <path>`. Not every existing file is
  formatted yet, so don't format whole folders as part of another change.

## Client conventions

- Standalone components with `OnPush`, zoneless change detection and signals.
- State lives in NgRx under `src/app/+state`, one feature per folder. Each action has its own file
  in `actions/` with its reducers and effects, built with `createHttpAction` and
  `createFunctionalEffect`.
- UI controls come from [jig](https://jig.awdlab.dev) (`@awdlab/jig`). The app theme is in
  `src/app/theme`; prefer changing it over styling single instances. Known gaps of jig and their
  workarounds are listed in
  [the modernization design](docs/superpowers/specs/2026-12-04-frontend-modernization-design.md#jig-gaps).
- Every visible text goes into both `i18n/en.json` and `i18n/de.json`.
- Format with the Prettier config in `src/client`.

## Tests

- Unit tests are `*.spec.ts` next to the code and run on Vitest.
- End-to-end specs run against a stubbed backend; a request nobody stubbed fails the test.
- The app is mostly used on phones. Every spec runs as an Android (Chromium) and as an iPhone
  (WebKit), and the smoke test runs as the Android. What needs a service worker runs on Chromium
  only; push and installed-app behaviour on iOS can only be checked on a real iPhone.
- Specs and page objects use the harnesses exported by `e2e/controls`. Only that folder may know
  about jig.
- Keep the number of end-to-end tests low: each one boots the Angular app again, which is most of
  its run time. Before adding a test, look for one that starts on the same page with the same
  user, viewport and language, and add a `test.step` to it. A new test is for a start that no
  existing one shares, and for `[known bug]` tests and the test that pins what happens today next
  to them. Merging keeps every assertion.
- A `[known bug]` test (`test.fail`, `it.fails`) documents an existing bug. If your change makes
  it pass, remove the marker and the label. Don't fix such a bug as a side effect.
- Don't weaken or delete tests to get a green run.
- Integration tests create their system under test with `Sut.CreateAsync()` and set up data with
  the builders in `Builders/`. Push messages go to `Push/FakePushService`.

## Dependencies

- pnpm only installs releases older than 7 days (`minimumReleaseAge`). Don't add exclusions.
- `FluentAssertions` stays below version 8, which needs a paid license for commercial use.
- A new .NET major is a deliberate change to target frameworks, packages, Docker images and CI
  together.
- TypeScript stays on 6.0 while Angular does not accept 7.
- GitHub Actions are pinned to commit hashes, with the version in a comment.
- Dependabot proposes updates; `.github/dependabot.yml` says which packages move together.
  It does not run Angular's `ng update` migrations, so run them on the branch of a major update.
