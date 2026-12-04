# Tests and Validation

Read this before writing, moving or deleting a test, deciding which file and which level a test belongs at, writing a test that needs a database, asserting on a version, fixing a test that fails only sometimes, or deciding what to run after a change.

### Test Layout

Tests live in a `tests/` directory at the package root, never beside the source files they cover. A package with nested source roots puts `tests/` at the root of that source tree, as `packages/plugins/app-plugin-authentication/server/tests` does.

A plugin, an example or an application template groups its tests by the source directory they cover, and its `vitest.config.ts` picks the environment by directory through Vitest `projects`, so a test needs no `// @vitest-environment` line and one placed in the wrong directory fails in the wrong environment rather than passing by accident:

| Directory                           | What goes there                                                               | Environment |
| ----------------------------------- | ----------------------------------------------------------------------------- | ----------- |
| `tests/client/`                     | Pages, components, client services and runtime logic                          | jsdom       |
| `tests/server/`                     | Services, repositories, route declarations, permission boundaries             | Node        |
| `tests/database/`                   | `describeMigration()` and seed tests                                          | Node        |
| `tests/cli/`                        | Commands the package contributes                                              | Node        |
| `tests/project/`                    | Files at the package root and the build: `package.json`, tsconfigs, artifacts | Node        |
| `tests/fixtures/`, `tests/helpers/` | Test data, fixture applications and shared helpers, never a `*.test.ts`       | —           |
| `tests/setup/` (applications only)  | `setupFiles`                                                                  | —           |
| `tests/playwright/` (templates)     | Playwright tests against a running application; Vitest excludes it            | Browser     |

`packages/tools/app-testing/vitest.config.ts` is the configuration shape, and `pnpm plugin:create` generates it. A package without client code keeps the Node project alone and adds the jsdom one with its first client test. Packages that predate this layout move to it as they are worked on; until a package has moved, a new test follows the layout it already has. Libraries and tools are not bound to it: their subdirectories reflect whatever the package needs, such as `tests/unit` and `tests/integration` in `packages/libs/db`.

Name test files `*.test.ts` or `*.test.tsx`. Vitest discovers them through the configuration’s include patterns; confirm that a new or moved file appears in the intended project’s test summary. A file outside those patterns can be silently omitted, especially when `passWithNoTests` is enabled.

Test files stay out of the build. Keep `include` in the package `tsconfig.json` pointed at `src` so `tests/` is excluded from the emitted output, unless the package deliberately typechecks its tests the way `packages/libs/db` does.

### Extend the Test That Covers the Feature

Before creating a test file, search the package's `tests/` for the route, service, component or command you changed, and add your case to the file that already covers it, beside the cases it varies from. A new file is for a feature no file covers yet, and is named after that feature. In a server file built on `createAppTest()`, an added case shares the application the file already started and costs one more request; a new file starts and installs another application.

A bug fix adds a case to the feature's file that fails without the fix, named by the behaviour it guarantees ("keeps the draft when the dialog closes"), never a file named after the bug, the issue or the fix, such as `issue-1234.test.ts` or `duplicate-import-fix.test.ts`. Nobody working on the feature later finds such a file, so its case is never updated and is duplicated by the next fix.

### Choose the Cheapest Level That Can Fail

Write each test at the lowest level at which it fails when the change is reverted. The costs below are rough figures for one CI runner running four packages at a time, read from the Quality runs:

| Level                | How                                                                                             | Cost                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Pure logic           | Call the function, schema, reducer or formatter directly; no application, no database           | Milliseconds per case                                                                   |
| Component            | `renderWithApp()` in `tests/client/`, jsdom                                                     | About half a second per file for the environment, then 0.1 to 1 second per case         |
| Server               | `createAppTest()` in `tests/server/`, one application per file (`scope: 'file'`, the default)   | 2 to 5 seconds per file to start and install, then 0.1 to 0.5 seconds per request       |
| Template application | A template's `tests/`, which start the template with every plugin it composes                   | 3 to 5 seconds per server file; the default template's 101 files take about two minutes |
| Create-app smoke     | CI generates an application from the packed tarballs, then installs, tests, builds and boots it | 5 to 9 minutes per run, in CI only                                                      |

Validation rules, formatting, state transitions and URL building are pure logic even when a page uses them: test the function there, and let the page test check once that the page wires it. A permission boundary, a migration, a seed and a route's declared contract need the server level. `scope: 'test'` starts a fresh application for every case, so use it only for a case that must not see what an earlier one installed or wrote. A template test is for what exists only when the plugins are composed, such as a flow across plugins or the template's own configuration; one plugin's behaviour is tested in that plugin, which is cheaper and runs on every change to it.

### Tests Not to Write

- A test that reads a `.ts` or `.tsx` source file and matches its text, such as asserting that a file contains an import, a call or a string. It breaks on refactors and passes on broken behaviour. Test the behaviour; a rule about how source is written belongs in the linter or a `scripts/check-*.mjs` check. Checks of manifests, configuration and build output in `tests/project/` are not this.
- A case for what `pnpm typecheck` or the linter already refuses: a wrong argument type, a missing required option, an unknown property.
- The same behaviour at two levels. When a server test proves a route refuses a user, the page test does not prove it again through a stubbed response; it checks only how the page shows the refusal.
- Cases that differ only in their data. Write one `it.each` (or `test.each`) with a table of inputs and expectations.
- A snapshot of a whole page or a large object. It fails on every unrelated markup change and is updated without being read. Assert what the user sees by role and accessible name, or the few fields that matter; an inline snapshot of a small, stable value is fine.
- Implementation details: private functions, internal state, CSS class names, how often an internal helper was called, or the order of calls nothing depends on. Go through the public entry: the exported function, the route, the command, the rendered role. A `vi.fn()` passed in at a boundary the code under test receives, such as `answerApi()`, is fine.

### Delete What a Change Makes Redundant

The pull request that makes a test redundant deletes it: the case for an option that was removed, a case a cheaper test you added now covers, the copy left behind when a case moved to another level (move it rather than copy it), and a file whose every case another file has. A test that no change can make fail any more is deleted, not skipped.

### Database Tests Do Not Choose a Dialect

A test outside the `@nocobase/db` packages that needs a database gets it from `@nocobase/db-testing` rather than configuring one: `createDatabaseTest()` gives each test migrated databases on the dialect `NOCOBASE_TEST_DB_DIALECT` names, SQLite when it is unset, and `describeMigration()` is the migration test described under "Database Migration Development". Such a test does not import a `@nocobase/db-<dialect>` package, does not configure `dialect: 'sqlite'` or `':memory:'`, and does not reach for SQL that only one database understands — `PRAGMA`, `sqlite_master`, triggers. Assert on the schema with `expectCollection()`, which compares Field and Collection names rather than physical ones, and prepare rows through a Repository or `connection.query`. `packages/libs/db-testing/README.md` lists what to write instead of each SQLite-specific form.

A plugin, an example or an application template takes all of this from `@nocobase/app-testing` instead, and depends on it alone: `./server` re-exports `@nocobase/db-testing/vitest` and adds `createTestApp()` and `createAppTest()`, which start the whole application on test databases of its own, `./cli` re-exports `@nocobase/app-cli/testing`, and `./client` renders a page inside a started client application with `renderWithApp()`, so a page test reads the real API client, services and strict translations of the plugins it passes in `plugins`, with a test toaster whose messages `toasts()` lists, instead of a `vi.mock('@nocobase/app-client')`. `@nocobase/app-plugin-authentication/testing` signs in through such an application, so a route's permission boundary is tested as a user meets it. Libraries, tools and the application runtime packages keep using `@nocobase/db-testing` and `@nocobase/app-cli/testing` directly, because `@nocobase/app-testing` is built on them. One entry keeps one copy of `@nocobase/db-testing` per package, whose provisioner cache and stale-database cleanup exist once per copy, and leaves a single package to name when an application's tests change.

The default run stays on SQLite so `pnpm test` needs no server, which is exactly why a test that only works on SQLite goes unnoticed: nothing fails until someone selects another dialect. A test whose subject is SQLite itself — the SQLite driver, or configuration that names it — is the exception and stays where it is, declaring so in its first lines with `// db-test-portability: sqlite-only — <why>` (or `dialect-specific` for one about every dialect's configuration). `pnpm db-tests:check` (`scripts/check-db-test-portability.mjs`, part of `pnpm check` and CI) reads every test and test helper outside the database packages and fails on a dialect import, the SQLite driver, `':memory:'`, `dialect: 'sqlite'`, `PRAGMA`, `sqlite_master` or a trigger without that marker, and in a plugin, an example or a template it also fails on an import of `@nocobase/db-testing` or `@nocobase/app-cli/testing`, which no marker exempts. A template's tests ship to the applications it generates and carry no note about this repository's checks, so the few whose subject is SQLite are listed in the script's `EXEMPT` instead; the check fails once a listed file or a marker no longer covers a violation, so every exemption only shrinks.

### Never Assert a Package's Own Version as a Literal

A test must not spell out the version of a package in this repository. Read it from the manifest instead:

```ts
import packageMetadata from '../package.json' with { type: 'json' };

expect(service.getInfo()).toMatchObject({ version: packageMetadata.version });
```

The release workflow runs `changeset version` and then runs the tests, so every published package is on a version different from the one committed by the time the suite executes. A literal that matches today fails during the next release, and it fails after the version bump — the point where the branch has already been rewritten and the run has to be repaired before anything can ship. `@nocobase/app-plugin-system-info` broke a release exactly this way, asserting `'0.0.1'` against a package `changeset version` had just moved to `0.1.0-beta.0`. Use the manifest import shown above, or resolve the dependency’s `package.json` through `createRequire`, rather than repeating its version.

This applies to the version of any workspace package, whether the test owns it or depends on it. It does not apply to a version a test makes up for a fixture it writes itself — `version: '1.0.0'` in a synthetic `package.json` describes nothing real and never drifts.

The same reasoning covers anything else a release rewrites. Assert against the manifest, not against a copy of what it currently says.

### Make Tests Independent of Time, Machine and Order

A test that passes today and fails next week, on another machine or beside another file fails for everyone at once, on pull requests that never touched it. Control everything the test does not create itself:

- **Time.** A test that needs a particular time fakes the whole clock with `vi.useFakeTimers({ toFake: ['Date'] })` and `vi.setSystemTime(new Date('2026-11-25T17:00:00.000Z'))`, moves it with `vi.setSystemTime()`, and calls `vi.useRealTimers()` in `afterEach`, not halfway through, because rows written on the fake clock then meet a real one that disagrees. Never replace `Date.now` alone or the `Date` constructor alone: libraries read both. better-auth sets a session's expiry from `Date.now()` and checks it against `new Date()`, so the route tests of `app-plugin-verification`, which froze only `Date.now()`, started failing on every pull request exactly seven days after their frozen instant. The Oxlint and ESLint presets refuse `vi.spyOn(Date, 'now')`, assigning `Date.now` and replacing the global `Date` in test files (`nocobase/no-partial-clock-fake`). Without a fake clock, no expectation depends on when the test runs: no literal date compared with the real clock, nothing that changes with the hour, the day, the end of a month or the year. Check it by moving the fixed instant years forward and back; the test still passes.
- **Waiting.** Wait for the state you assert (`findBy*`, `waitFor`, `vi.waitFor`, an event), never for an amount of time: a sleep or `setTimeout` used as synchronization passes on a fast machine and fails under CI load. For controls, see [Wait for a Control to Be Interactive Before Using It](#wait-for-a-control-to-be-interactive-before-using-it).
- **Timezone and locale.** The result does not depend on `TZ` or the machine's locale. Build and compare instants in UTC (`Date.UTC()`, ISO strings ending in `Z`), and when the subject is formatting or a calendar day, pass the timezone and locale explicitly. A case that passes only under `TZ=UTC` fails on the machine of everyone in another zone.
- **Network.** No real DNS and no remote host, including a name expected not to resolve: some resolvers answer every name, so a test that expects `no-such-host.invalid` not to resolve fails on those machines. Start a local server on port 0, or stub the client or the resolver at the boundary.
- **Shared state and order.** A test passes alone (`vitest run <file> -t <name>`) and beside any other: Vitest runs a package's files in parallel, and CI runs packages beside each other in no fixed order. Port 0, a `mkdtemp` directory and restored globals are covered in [How CI Runs the Tests](#how-ci-runs-the-tests); in addition, a case leaves nothing for the next case or file to read and relies on nothing an earlier one left.
- **Randomness.** When an assertion depends on a generated id, token or order, inject the value or fix the seed; otherwise assert its shape.

When a test fails intermittently, find what it depends on and control that. A retry, a longer timeout, a looser assertion or `skip` only hides the dependency, and a rerun that passes is not a fix.

### Wait for a Control to Be Interactive Before Using It

A control's accessible name is in the DOM before the component that owns it can respond: the label of a menu, popover, select or dialog trigger renders while the trigger is still mounting, and a click that lands then does nothing. Find such a trigger by the state that proves it is ready, such as `findByRole('button', { name, expanded: false })` for a menu, and click what that returned; then wait for the result, such as `findByRole('menu')`. Never click straight from `findByRole('button', { name })` or `getByText(label)` and then expect the overlay, because it passes on a fast machine and fails under CI load.

### How CI Runs the Tests

The `Test` check is defined in `chenos/nocobase-ci` (`.github/workflows/nocobase3-quality.yml`) and runs in that CI repository pool, not in this repository. It is split across runners by package: the slowest packages are assigned by name to shards such as `Test (agents)`, and `Test (others)` runs every remaining package plus `pnpm scripts:test` and `pnpm db:test`. Each runner starts each package's own `vitest run` through `pnpm -r --no-sort`, four packages at a time and in no fixed order, so the tests of unrelated packages share its cores, file system and network. A pull request tests only the packages its diff touches and the packages depending on them (`scripts/select-quality-scope.mjs`). The two application templates' tests are not part of `Test`: `Create-app smoke (default)` and `Create-app smoke (examples)` run them with `pnpm test` inside an application generated from the packed tarballs, so they see the published packages, not workspace sources.

A test therefore never depends on which packages run beside it or before it. It listens on port 0 rather than a fixed port, writes under a directory it created with `mkdtemp` rather than a fixed path in `/tmp` or the home directory, uses only databases it provisioned, restores any environment variable or global it changes, writes nothing into another package, and reads another package's files only as [package-dependencies.md](package-dependencies.md) describes, so that a change to them still selects it.

After a run, the Vitest presets of `@nocobase/dev-config` print the ten slowest test files of the package and mark those taking 30 seconds or more; in CI they also add every file of 30 seconds or more to the job summary. Such a file usually starts an application per case or holds cases that belong at a cheaper level, so look at it when you work on that package. Nothing fails for being slow, since a busy runner is slow too.

### Validation

Run `lint`, `typecheck`, `test`, and `build` for the packages you modified, and for the packages that consume what you changed. Scope the run to those with `pnpm --filter <package>`; a workspace-wide `pnpm -r test` takes minutes and is CI's job, not a routine step after an edit.

Widening the scope is worth it when a change reaches further than the package it lives in: an exported type or signature, a shared configuration preset, or anything a generated application depends on. Judge that from the change itself rather than running everything by reflex.

Root `pnpm check` also performs incremental formatting and publish-ready tarball checks. The Husky + lint-staged pre-commit hook fixes staged files automatically, but it does not replace CI.

The executable source of `@nocobase/dev-config` is TypeScript, while its npm
exports resolve to compiled ESM JavaScript and declarations in `dist`. When
changing `packages/tools/dev-config`, run
`pnpm --filter @nocobase/dev-config check`; do not hand-edit generated output.
