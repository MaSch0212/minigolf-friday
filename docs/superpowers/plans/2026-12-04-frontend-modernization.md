# Frontend Modernization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the toolchain and all npm packages up to date, move to Angular 22, replace PrimeNG with jig and Jest with Vitest, without breaking behavior or layouts.

**Architecture:** One branch (`next`), staged commits: toolchain, Angular majors, jig (foundation, services, templates, harnesses), Vitest, remaining packages, visual comparison. The existing Playwright and unit suites are the safety net; the screenshot baseline is the yardstick for looks.

**Tech Stack:** Node 26, pnpm 12, Angular 22, NgRx 22, TypeScript 6.0, @awdlab/jig 0.0.14, Vitest, Tailwind 4, ESLint 10.

**Spec:** `docs/superpowers/specs/2026-12-04-frontend-modernization-design.md`

## Global Constraints

- `minimumReleaseAge: 10080`, no `minimumReleaseAgeExclude`. Every picked version is at least 7 days old on the day it is installed.
- Node `>=26` (26.13.1 as of 2026-12-04); `packageManager` is the newest pnpm older than 7 days.
- TypeScript `~6.0`.
- `@awdlab/jig` 0.0.14, `@awdlab/jig-themes` 0.0.11, `@awdlab/jig-playwright` 0.0.9 (or newer, if old enough and peers match).
- NuGet packages and `mise.toml` are not touched.
- No test is deleted, skipped or weakened. `[known bug]` tests keep `test.fail`; one that starts passing is reported.
- Nothing under `e2e/specs` or `e2e/pages` refers to jig or PrimeNG internals.
- Before writing code against a jig control, read it with the jig MCP server (`get_control`, `map_component`, `get_control_theme`). A jig bug or gap is recorded in the spec under "jig gaps" and told to the user.
- Looks: similar, not pixel perfect; nothing overlapping, clipped or newly scrolling.
- Commands run in `src/client` unless said otherwise. Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. No pushing.

## Review Focus

- Dates and times in both languages: `de` shows `dd.MM.yyyy`, `en` shows `MM/dd/yyyy`, and the payloads sent stay what they are today. (Task 4)
- Half-typed or cleared time or date: the form stays invalid with the existing error text, nothing is sent. (Task 4)
- Select, list box, popover and calendar opened inside a modal dialog on a phone: on top, clickable, not clipped. (Task 5)
- Failed requests: error toast and inline error message still appear, also from effects with no component of their own. (Task 3)
- Installed PWA updating from the old build to the new one: the update button appears and the user stays signed in with language and theme kept. (Task 8)

## Final file layout (new or notably changed)

| Path | Responsibility |
|---|---|
| `src/client/pnpm-workspace.yaml`, `pnpm-workspace.yaml` | release age, allowed build scripts |
| `src/client/src/app/theme/` | jig preset overrides, color tokens |
| `src/client/src/app/services/toast.service.ts` | app toasts on jig |
| `src/client/src/app/services/confirm.service.ts` | confirm dialog on jig |
| `src/client/src/styles/` or `styles.scss` | card style, Tailwind entry, token mapping |
| `src/client/e2e/controls/index.ts` (+ `local/`) | jig harness exports, local harnesses where jig differs |
| `src/client/eslint.config.js` | flat config |

---

### Task 1: Toolchain

**Files:** Modify `package.json`, `src/client/package.json`, both `pnpm-lock.yaml`, `.github/workflows/build-and-test.yml`, `README.md`; Create `pnpm-workspace.yaml`, `src/client/pnpm-workspace.yaml`.

**Interfaces:** Produces the install command `pnpm install` at the root, used by every later task.

- [ ] **Step 1:** Look up the newest pnpm at least 7 days old (`npm view pnpm time --json`); set `packageManager` in both manifests, `engines.node: ">=26"`, root `@types/node` `^26`.
- [ ] **Step 2:** Create both workspace files with `minimumReleaseAge: 10080`; move `pnpm.neverBuiltDependencies` into the client's file using the pnpm 12 setting for build scripts (check the pnpm docs for its name).
- [ ] **Step 3:** CI: replace the Corepack step with `pnpm/action-setup`, then `actions/setup-node` with `node-version: 26` and pnpm cache over both lockfiles. README prerequisites: Node 26, pnpm instead of Corepack.
- [ ] **Step 4:** Run `pnpm install` at the root. Expected: succeeds, no release-age violation. Existing locked versions that are younger than 7 days are re-resolved, not excluded.
- [ ] **Step 5:** Verify still green on Angular 18: `pnpm test`, `pnpm exec ng build`, `pnpm e2e`.
- [ ] **Step 6:** Commit `build!: move to Node 26 and pnpm 12 with a release age of 7 days`.

### Task 2: Angular 22 and NgRx

**Files:** Modify `src/client/package.json`, lockfile, `angular.json`, `tsconfig*.json`, sources touched by migrations.

**Interfaces:** Produces an Angular 22 workspace using `@angular/build` builders. The build stays red (PrimeNG) until Task 5.

- [ ] **Step 1:** For each major 19, 20, 21, 22: `pnpm exec ng update @angular/core@N @angular/cli@N @ngrx/store@N --allow-dirty --force`; commit each as `build!: upgrade to Angular N`.
- [ ] **Step 2:** On 22: builders `@angular/build:application`, `dev-server`, `extract-i18n`; remove `@angular-devkit/build-angular`. `provideZonelessChangeDetection`, drop `zone.js`, `@angular/animations` and `provideAnimations`. `APP_INITIALIZER` becomes `provideAppInitializer`. `typescript ~6.0`. `@ngneers/signal-translate` and `easy-ngrx-distinct-selector` 22.
- [ ] **Step 3:** Remove `primeng` and its stylesheet imports from the manifest and styles.
- [ ] **Step 4:** Run `pnpm exec tsc -p tsconfig.app.json --noEmit`. Expected: every remaining error is a PrimeNG import or its consequence. Fix any other.
- [ ] **Step 5:** Commit `build!: upgrade to Angular 22 and drop PrimeNG (build broken until jig is in)`.

### Task 3: jig foundation and app services

**Files:** Create `src/app/theme/*`, `src/app/services/toast.service.ts`, `confirm.service.ts` and their specs; Modify `app.config.ts`, `app.component.*`, `translate.service.ts`, `theme.service.ts`, `utils/ngrx.utils.ts` + spec, `styles.scss`, `light-theme.scss`, `dark-theme.scss`, `tailwind.config.js`, `i18n/`.

**Interfaces — Produces:**
- `ToastService.show(options: { severity: 'success' | 'info' | 'warn' | 'error'; summary: string; detail?: string; life?: number }): void`
- `ConfirmService.confirm(options: { header: string; message: string; acceptLabel: string; rejectLabel: string; acceptIcon?: string; danger?: boolean }): Promise<boolean>`; the dialog has `data-testid="confirm-dialog"`, accept button `data-testid="confirm-accept"`.
- Global CSS class `app-card` (with `app-card-title`) replacing `p-card`.
- `TranslateService.dateFormat: Signal<'MM/dd/yyyy' | 'dd.MM.yyyy'>`

- [ ] **Step 1:** Write failing specs (Jest syntax for now):

```ts
it('errorToastEffect shows a toast when the action fails', () => {
  // as today, with ToastService faked
  expect(show).toHaveBeenCalledWith(
    expect.objectContaining({ severity: 'error', summary: 'Saving failed', detail: 'Try again later.' })
  );
});
it('switches jig and the date format with the app language', async () => {
  await useLanguage('de');
  expect(i18n.language()).toBe('de');
  expect(translate.dateFormat()).toBe('dd.MM.yyyy');
  await useLanguage('en');
  expect(translate.dateFormat()).toBe('MM/dd/yyyy');
});
it('resolves true on accept and false on cancel or close', async () => { /* drive the dialog buttons */ });
```

These run for the first time after Task 7 sets up Vitest; until then they are type-checked only.
- [ ] **Step 2:** Install jig, jig-themes, `@floating-ui/dom`, `@iconify/icons-tabler`; register `provideJigControls` with a preset, `withDefaultIcons()`, `withToasts()`; set `defaults.inputField.showRequiredMarker: true`; connect dark mode to `ThemeService` (jig expects the `dark` class on `<html>`; keep `body.dark` too).
- [ ] **Step 3:** Theme: override tokens and parts so primary is violet (light, Lara `#8b5cf6`) and indigo (dark, Lara `#818cf8`), surfaces, radius, font family, 14px base and control heights match the baseline. Map the Tailwind color names to jig tokens; delete unused names. Replace `primeng.*.json` with nothing: jig ships `en` and `de`.
- [ ] **Step 4:** Implement the services; replace `MessageService` and `PrimeNGConfig` in `ngrx.utils.ts`, `translate.service.ts`, `app.component.ts`. Toast host carries `data-testid="toasts"`.
- [ ] **Step 5:** Commit `feat!: add jig, its theme and the app's toast and confirm services`.

### Task 4: Forms and dates

**Files:** Modify `components/{login,maps/map-dialog,users/user-dialog,users/user-push-dialog,users/user-welcome-dialog,events/event-form,events/create-event-dialog,events/event-timeslot-dialog,events/event-details/modify-external-uri-dialog,user-settings}`, `directives/error-text.directive.ts`, `directives/reset-ng-model.directive.ts`.

**Interfaces:** Consumes Task 3. The timeslot form control becomes `time: FormControl<string | null>` holding `HH:mm`; the request body is unchanged.

- [ ] **Step 1:** Migrate per the spec's mapping table; keep every `data-testid` on the control's host. Inputs sit in `jig-input-field` with a floating label kind; error texts stay under their field. Date and date-time use `jig-calendar` with `[format]` from `translate.dateFormat()` and the same minimum dates as today; time uses `jig-mask-input`.
- [ ] **Step 2:** Add to `e2e/specs/event-list.spec.ts` and `event-details.spec.ts` (run in Task 6):

```ts
test('creates an event with a date typed in German format', …
  // lang 'de': date.fill('28.06.2030'); deadline.expectValue('28.06.2030 19:45')
  // body equals { date: '2030-06-28', registrationDeadline: '2030-06-28T17:45:00.000Z' }
);
test('does not save an incomplete time', …
  // time.fill('1'); save.click(); timeslotDialog.expectOpened(true); createEventTimeslotRequests is []
);
```
- [ ] **Step 3:** Commit `feat!: move forms and dialogs to jig`.

### Task 5: Pages, lists and shell

**Files:** Modify the remaining components under `components/` (menu, footer, notification prompt, maps, users, events, event details, timeslot, instances dialog, player events, details) and their `.scss`.

**Interfaces:** Consumes Tasks 3 and 4. The menu keeps `data-testid="admin-menu"`.

- [ ] **Step 1:** Migrate per the mapping table; `ConfirmationService` calls become `if (await this._confirm.confirm(...))`. The menu: jig buttons in a bar on wide screens, a button opening a `jig-menu` below Tailwind's `md`.
- [ ] **Step 2:** `pnpm exec ng build`. Expected: succeeds. `grep -ri primeng src` finds nothing; no `.p-` selector is left.
- [ ] **Step 3:** Run the app against stubs (`pnpm exec playwright test -c playwright.baseline.config.ts` once Task 6 harnesses exist, or the dev server meanwhile) and check dialogs with open overlays on the mobile viewport.
- [ ] **Step 4:** Commit `feat!: move pages and navigation to jig`.

### Task 6: Playwright on jig

**Files:** Modify `e2e/controls/index.ts`, `e2e/pages/*`, `e2e/fixtures/*` as needed, `e2e/baseline/screenshots.spec.ts` (locators only); Create `e2e/controls/local/{confirm-dialog,time-input,calendar}.ts` where jig's harness differs; Delete `e2e/controls/primeng/`.

**Interfaces:** `e2e/controls` keeps exporting the neutral names used today (`ButtonHarness`, `SelectHarness`, `CalendarHarness`, …) with the same methods the pages call.

- [ ] **Step 1:** Install `@awdlab/jig-playwright`; re-export its harnesses; add local ones only where needed (`CalendarHarness.fill(value: string)` and `expectValue` keep working).
- [ ] **Step 2:** Add to `e2e/specs/event-timeslot.spec.ts` (mobile viewport via `test.use`):

```ts
test('picks a player from a list inside a dialog on a phone', …
  // users dialog: addAvoid.click(); avoidOptions.clickItemByText('Bob'); expect(avoided).toHaveText(['Bob'])
);
```
Place it in `users.spec.ts` if that reads better; viewport 390x844.
- [ ] **Step 3:** `pnpm exec tsc -p e2e/tsconfig.json`, then `pnpm e2e` and `pnpm e2e:serve`. Expected: all pass, `[known bug]` tests fail as expected. Fix the app, not the assertions.
- [ ] **Step 4:** Commit `test: drive the end-to-end tests through jig harnesses`.

### Task 7: Vitest

**Files:** Modify `angular.json` (`test` uses `@angular/build:unit-test`, runner vitest), `tsconfig.spec.json` (`types: ["vitest/globals"]`), all `*.spec.ts`, `package.json`, `playwright`-unrelated CI steps if names change.

- [ ] **Step 1:** Add `vitest` and `jsdom`; remove `jest`, `jest-environment-jsdom`, `@types/jest`. `jest.*` becomes `vi.*`; `TestBed.flushEffects()` becomes `TestBed.tick()`; TestBed gets `provideJigControls({ theme: { preset }, disableAnimations: true })` where controls render. `pretest` is removed if the builder no longer writes `dist/test-out`.
- [ ] **Step 2:** `pnpm test`. Expected: the same number of specs and tests as before the upgrade plus those added in Task 3, all pass. Compare counts with `git stash`-free `git show 5edd1cd` runs recorded in Task 1 Step 5.
- [ ] **Step 3:** Commit `test: run the unit tests with Vitest`.

### Task 8: Remaining packages

**Files:** Both manifests and lockfiles, `tailwind.config.js` / CSS entry, `.postcssrc.json`, `eslint.config.js` (delete `.eslintrc.json`, `.eslintignore`), `.prettierrc.js`, `tools/openapi-gen.ts`, `.github/dependabot.yml`.

- [ ] **Step 1:** Tailwind 4 (CSS-first config, `@iconify/tailwind4`, no preflight as today); `pnpm exec ng build` and spot-check icons. Commit.
- [ ] **Step 2:** ESLint 10 flat config with `@ngneers/eslint-config` 3, `@ngneers/eslint-config-angular` 3, `angular-eslint`, keeping today's rules (`prefer-on-push-component-change-detection`, `no-console`, `ng-module-sort` if it supports flat config, else report). `lint` script is `eslint ./src`. `pnpm lint` passes. Commit.
- [ ] **Step 3:** Everything else to the newest allowed version (`pnpm outdated` shows only TypeScript 7 and releases younger than 7 days). Remove unused packages (check each with a search, e.g. `@types/eslint`, `autoprefixer`, `@angular/platform-browser-dynamic`). `pnpm prepare` regenerates the API with the new goast; build stays green. Commit.
- [ ] **Step 4:** PWA update check: build the old commit (`5edd1cd`) in a temporary worktree, serve it, sign in, then swap the served folder to the new build. Expected: update button appears; after applying, still signed in, language and theme kept. Record the result.

### Task 9: Compare looks and verify

- [ ] **Step 1:** `BASELINE_DIR=<scratch dir> pnpm exec playwright test -c playwright.baseline.config.ts`. Expected: 60 pass.
- [ ] **Step 2:** Compare all 172 pairs side by side; fix layout breaks and clear color, size or spacing differences in the theme; repeat until only intended differences remain.
- [ ] **Step 3:** Run `pnpm lint`, `pnpm test`, `pnpm e2e`, `pnpm e2e:serve`; at the root `pnpm client:build`, `pnpm server:build`, `pnpm test:integration`, `pnpm docker:build`. Expected: all pass; note bundle size against the 800kb warning and 1mb error budgets.
- [ ] **Step 4:** Show the user before/after images of the remaining differences and report jig gaps. Only after their OK: delete `docs/superpowers/ui-baseline`, `e2e/baseline`, `playwright.baseline.config.ts`. Commit.
