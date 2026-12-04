# Frontend modernization: Node 26, Angular 22, jig, Vitest

## Intent

The app's toolchain and frontend packages are old, and PrimeNG's newest versions are no longer
free. This stage brings Node, pnpm, Angular and all npm packages up to date, replaces PrimeNG
with [jig](https://jig.awdlab.dev) and moves the unit tests to Vitest. Users should recognize
the app afterwards: controls look similar to today's and layouts keep working.

## Goals

- Node 26 and the newest pnpm, with `minimumReleaseAge` of 7 days.
- Angular 22 and all npm packages updated.
- PrimeNG removed, jig in its place, looking similar to today in light and dark, on desktop and
  mobile. Not pixel perfect.
- Unit tests on Vitest.
- Unit, Playwright and integration tests passing, locally and in CI.

## Non-goals

- NuGet packages, `mise.toml`.
- New features, redesign, fixing the known bugs pinned by tests.
- Signal forms or other rewrites the upgrade does not force.

## Anti-goals

- Broken or noticeably shifted layouts.
- Specs or page objects that know about jig internals; that stays in `e2e/controls`.
- Weakened or deleted tests to get green.

## Constraints

- Work happens on `next`.
- The 7-day release age also decides which versions are picked. As of 2026-12-04 that means for
  example Angular 22.3.0 (not 22.3.2) and Node 26.13.1 (not 26.14.0). No exclusions are added.
  jig 0.0.14, jig-themes 0.0.11 and jig-playwright 0.0.9 are old enough.
- TypeScript 6.0: Angular 22 does not accept 7.
- jig requires Angular 22, and PrimeNG 17 cannot follow there. So the app cannot build between
  the Angular upgrade and the end of the jig migration.
- jig is at 0.0.x. A missing feature or a bug in it is reported to the user, with the workaround
  chosen.

## Approaches

### UI library (user's choice: jig directly)

| Approach | Trade-off |
|---|---|
| **jig on Angular 22 (chosen)** | One UI migration. Larger step; jig is young. |
| PrimeNG 21 on Angular 22 | Smaller step, but unsupported peer range and a second migration later. |
| PrimeNG 21 on Angular 21 | Supported, but no Angular 22. |

### Unit tests (user's choice: Vitest)

| Approach | Trade-off |
|---|---|
| **Angular's Vitest builder (chosen)** | Angular's default. Specs need `jest.*` turned into `vi.*`. |
| `jest-preset-angular` | Fewer spec changes, third-party dependency. |
| `@angular-builders/jest` | Keeps `ng test`, still needs the webpack build package. |

### Making jig look like today

| Approach | Trade-off |
|---|---|
| **A custom theme on a built-in jig preset (proposed)** | Colors, radius, spacing and per-control parts in one place; templates stay clean. |
| Utility classes and passthrough on each instance | Quick for one control, repeated over 65 buttons. |
| A theme written from scratch | Closest match, far more work than "similar" needs. |

The preset is the one that needs the least overriding; it is picked by comparing screenshots.

## Design

### Order

1. Toolchain, while the app still builds: Node, pnpm, release age, CI.
2. Angular 18 to 22 one major at a time with `ng update`, so its migrations run, together with
   NgRx and TypeScript.
3. PrimeNG to jig, including theme, Playwright harnesses and the specs that touch PrimeNG.
4. Jest to Vitest.
5. Remaining packages, including the majors: Tailwind 4, ESLint 10 with flat config, goast,
   SignalR, immer and the rest. Packages that end up unused are removed (for example `zone.js`,
   `@angular/animations`).
6. Screenshot comparison and fixes.

### Toolchain

- `packageManager` is the newest pnpm older than 7 days. `engines.node` is 26.
- `minimumReleaseAge: 10080` in a `pnpm-workspace.yaml` at the root and in `src/client`, which
  stay two separate installs. pnpm's newer settings replace `neverBuiltDependencies`.
- Node 25 and later ship no Corepack, so CI installs pnpm with `pnpm/action-setup`, then Node 26.

### PrimeNG to jig

| Today | Replacement |
|---|---|
| `p-button`, `pButton` | `jigButton`, with kinds matching filled, text, outlined, danger, rounded icon |
| `p-dropdown`, `p-listbox`, `p-dialog`, `p-overlayPanel`, `p-accordion` | `jig-select`, `jig-list-box`, `jig-dialog`, `jig-popover`, `jig-accordion` |
| `p-checkbox`, `p-inputSwitch`, `pTooltip`, `p-progressSpinner`, `pAutoFocus` | `jig-checkbox`, `jig-switch`, `jigTooltip`, `jig-spinner`, `jigAutofocus` |
| `pInputText`, textarea, float label, icon field, input group, password | `jigInput` inside `jig-input-field` with a floating label |
| `p-messages`, `p-toast` and `MessageService` | `jig-message`, jig's toast creator |
| `p-calendar` date and date with time | `jig-calendar` |
| `p-calendar` time only | `jig-mask-input` with an `HH:mm` mask: typed or stepped with arrow keys, no popup |
| `p-confirmDialog` and `ConfirmationService` | a small app service on jig's dialog |
| `p-card` | plain markup with a shared card style (jig has none) |
| `p-menubar` | the app's own menu built from jig buttons, with a jig menu on narrow screens |
| `PrimeNGConfig` translations | jig's `I18n`, following the app language; date formats per language |
| `p-ripple` | dropped |

### Theme and colors

- The theme lives in one folder. Light keeps today's violet primary, dark today's indigo, with
  today's surface colors, radius, font and control heights.
- Tailwind color names that refer to PrimeNG variables (`surface-a`, `text-color`, ...) are
  mapped to jig tokens in one place, and names nothing uses are removed.
- jig follows the app's existing light/dark setting.
- Global `.p-*` overrides are deleted or re-expressed in the theme.

### Looks: how "similar" is checked

`pnpm exec playwright test -c playwright.baseline.config.ts` (in `src/client`) captures every page,
dialog and open overlay in desktop and mobile, light and dark. The current state is in
`docs/superpowers/ui-baseline`. After the migration the same script writes to another folder
(`BASELINE_DIR`) and the pairs are compared: same arrangement, nothing overlapping, clipped or
newly scrolling, comparable colors, sizes and spacing. Differences that remain are listed for the
user with before and after images. The script, its config and the images are removed once the
user accepts the result.

### Tests

- Playwright: `e2e/controls/index.ts` re-exports `@awdlab/jig-playwright` harnesses and
  `e2e/controls/primeng` is deleted. Where behavior differs (picking dates, time input, confirm
  dialog), page objects or a local harness absorb it. What each spec verifies stays the same.
- Vitest: Angular's unit test builder, same specs and assertions. Specs that fake PrimeNG
  services fake the new ones.
- The `[known bug]` tests keep failing as expected. One that starts passing is reported.

### CI

Node 26 and pnpm setup as above; the existing steps stay.

## Done when

- `pnpm lint`, `pnpm test`, `pnpm e2e`, `pnpm e2e:serve`, `pnpm client:build`,
  `pnpm server:build` and `pnpm test:integration` pass.
- No `primeng`, `jest` or Angular 18 package is left.
- The screenshot comparison is done and the remaining differences are reported.
- Bundle budgets hold; if they need raising, the user is told by how much and why.

## Left to the builder

- Exact versions, within the release age and peer ranges.
- Which jig preset the theme builds on, and the structure of the theme files.
- Commit granularity.
