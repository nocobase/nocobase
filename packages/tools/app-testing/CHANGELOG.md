# @nocobase/app-testing

## 3.0.0-beta.2

### Patch Changes

- 15e0891: Add System settings › Edition and support to `@nocobase/app-plugin-foundation` for Community applications (`ce`): the edition in use, what Professional and Enterprise add, and links to upgrade in Customer Portal, compare prices, contact NocoBase or ask in the forum. `@nocobase/app-server` now publishes `edition` and `templateVersion` in `public.app` from the application's `package.json` so existing Community applications get the page automatically when upgrading while commercial editions never register it. A partner who provides the application sets `NOCOBASE_PARTNER_CODE` (`foundation.partner.code`) to their referral code, and the Customer Portal link carries it without a change to the template or the image.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-cli@3.0.0-beta.5

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/app-cli@3.0.0-beta.1
  - @nocobase/db-mssql@3.0.0-beta.1
  - @nocobase/db-mysql@3.0.0-beta.1
  - @nocobase/db-oracle@3.0.0-beta.1
  - @nocobase/db-postgres@3.0.0-beta.1
  - @nocobase/db-sqlite@3.0.0-beta.1
  - @nocobase/db-testing@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.13

### Patch Changes

- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [0caea49]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/app-cli@1.0.0-beta.48
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/db-sqlite@0.1.0-beta.7
  - @nocobase/db-postgres@0.1.0-beta.8
  - @nocobase/db-mysql@0.1.0-beta.9
  - @nocobase/db-mssql@0.1.0-beta.10
  - @nocobase/db-oracle@0.1.0-beta.7
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19

## 0.1.0-beta.12

### Minor Changes

- c48fc3c: An application can take over a page or an API route it does not own. `nocobase plugin eject <package> <unit...>` copies a plugin's page or endpoint into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and generates the registrations in `client/overrides/index.ts` and `server/overrides/index.ts`; `--list`, `--status`, `--merged`, `--check`, `--sync` and `--remove` list, compare, record, verify, regenerate and undo. A route that cannot be ejected is overridden by a module written by hand under `server/overrides/_app/`.

  The server runtime definition accepts `apiRouteOverrides`: each route takes the place of the plugin or framework route with the same method and path, in place, or takes a single path under a catch-all route such as `/auth/*`. Start fails when an override matches nothing and when an endpoint is overridden twice, and `Application#overriddenApiRoutes` lists what was taken over. A client route component override keeps the route's presentation with `presentation: 'inherit'`.

  User management is the first plugin written this way: every endpoint is one route file built from `@nocobase/app-plugin-users/server/route-kit`, the Users list and the user form are thin pages built from exported hooks and components, the client is published as TypeScript source with declarations, and the package ships its server source. On a phone the Users list now keeps its table rather than showing a card per user. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`.

  The Default template wires both registration modules into its runtime and tests that every overridden route requires sign-in and that the directories match their registrations, with `requestOverriddenApiRoutesAnonymously()` and the `application` option of `renderWithApp()` from `@nocobase/app-testing`. The application, upgrade, plugin development and Users Skills describe the workflow.

### Patch Changes

- f4e2488: Add a test helper that mounts each ejectable API route by itself and checks its anonymous access policy.
- Updated dependencies [ba83269]
- Updated dependencies [f4e2488]
- Updated dependencies [c48fc3c]
  - @nocobase/app-cli@1.0.0-beta.47
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 0.1.0-beta.11

### Patch Changes

- 8ff2df3: Applications can disable system settings, personal settings, chat, inbox and mail workspace routes independently. All five are enabled by default, so existing applications keep their pages when upgrading. Plugins can turn off their own pages with `{ disabled: true }` on `defineAppRoutes()` and the settings route helpers; disabled routes behave like `excludedRouteIds`, so overrides and header actions that target them no longer fail.
- Updated dependencies [300f760]
- Updated dependencies [28a7606]
- Updated dependencies [8ff2df3]
  - @nocobase/app-client@4.0.0-beta.13
  - @nocobase/app-server@5.0.0-beta.10
  - @nocobase/app-cli@1.0.0-beta.39

## 0.1.0-beta.10

### Minor Changes

- a6b9b74: `createTestAppConfig()`, and so every application `createTestApp()` and `createAppTest()` start, no longer writes `foundation: { scanOnStart: false }`: App Foundation no longer scans the application, so the section is gone. A `foundation` section a test passes in `config` is written as given.

### Patch Changes

- a6b9b74: Allow client tests to register application-owned routes alongside plugin routes, and register app-client's own translations, such as the built-in settings category titles, as an application does.
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-cli@1.0.0-beta.38
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/db-mssql@0.1.0-beta.6
  - @nocobase/db-mysql@0.1.0-beta.5
  - @nocobase/db-oracle@0.1.0-beta.5
  - @nocobase/db-postgres@0.1.0-beta.5
  - @nocobase/db-sqlite@0.1.0-beta.6
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.9

### Minor Changes

- 3e87619: App Foundation's `foundation.scanOnStart` setting (`FOUNDATION_SCAN_ON_START`, factory `defineFoundationConfig()` from `@nocobase/app-plugin-foundation/config`) turns off the background scan an application submits at start; it defaults to `true`. With it off, opening the page, Refresh and Count records still start a scan. `createTestAppConfig()` in `@nocobase/app-testing` sets `foundation: { scanOnStart: false }` for every test application, so tests no longer spend seconds of CPU on the scan or wait for it when the application closes; pass `config: { foundation: { scanOnStart: true } }` to keep it. Both templates register the `foundation` section.

## 0.1.0-beta.8

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [6cc8acf]
- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/db-mssql@0.1.0-beta.5
  - @nocobase/db-mysql@0.1.0-beta.5
  - @nocobase/db-oracle@0.1.0-beta.5
  - @nocobase/db-postgres@0.1.0-beta.5
  - @nocobase/db-sqlite@0.1.0-beta.6

## 0.1.0-beta.7

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.31

## 0.1.0-beta.6

### Patch Changes

- 8b30952: Isolate application command test storage in the test configuration directory. Respect the application mount path in test router links and navigation, and clean up runtime configuration immediately when initialization or rendering fails. Preserve the original failure when cleanup also fails, without reporting handled cleanup failures again at test completion. Document the test helpers' storage, routing and cleanup contracts.
- Updated dependencies [62da032]
- Updated dependencies [8b30952]
- Updated dependencies [4f0d96e]
  - @nocobase/app-client@4.0.0-beta.1
  - @nocobase/app-server@3.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.26

## 0.1.0-beta.5

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Make mail synchronization and office workflow views refresh from committed state notifications, including empty sync results, failures, cancellation and lifecycle transitions. Add optional periodic reconciliation to the shared refresh scheduler, pause hidden views, and retain one-minute reconciliation for transient announcements and out-of-band changes. Reduce existing task, run, session and chat fallback reads to one minute while retaining time-based computer status checks, external indexing status reads, deployment health probes and bounded initialization waits.

  Announce knowledge rechunking start and completion even when no chunks change, and support optional committed status notifications from external indexers. Continue tracking pending index work when some sections have already failed.

  Preserve application providers when `renderWithApp` rerenders its page. Exercise mail refresh through real application services and fix the mail account navigation translation key exposed by those checks.

- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-cli@1.0.0-beta.25
  - @nocobase/app-client@4.0.0-beta.0
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/db-mssql@0.1.0-beta.5
  - @nocobase/db-mysql@0.1.0-beta.5
  - @nocobase/db-oracle@0.1.0-beta.5
  - @nocobase/db-postgres@0.1.0-beta.5
  - @nocobase/db-sqlite@0.1.0-beta.6
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.4

### Patch Changes

- 69e212c: Move KingbaseES, Dameng and OceanBase driver ownership to NocoBase Pro while preserving optional peer dependencies, automatic loading and CLI configuration support. Install the selected driver through the Pro registry in the application's production dependencies and rebuild deployments; explicit driver registration remains optional. Test fixtures resolve external dialect provisioners from the consuming project.
- Updated dependencies [69e212c]
- Updated dependencies [943a9a8]
- Updated dependencies [943a9a8]
- Updated dependencies [1cd749c]
- Updated dependencies [bdb0581]
- Updated dependencies [9b946f4]
  - @nocobase/app-server@2.0.0-beta.7
  - @nocobase/app-cli@1.0.0-beta.22
  - @nocobase/db-testing@0.1.0-beta.2
  - @nocobase/db@1.0.0-beta.20
  - @nocobase/db-mssql@0.1.0-beta.4
  - @nocobase/db-mysql@0.1.0-beta.5
  - @nocobase/db-oracle@0.1.0-beta.4
  - @nocobase/db-postgres@0.1.0-beta.4
  - @nocobase/db-sqlite@0.1.0-beta.5

## 0.1.0-beta.3

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-cli@1.0.0-beta.19
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/db-dameng@0.1.0-beta.4
  - @nocobase/db-kingbase@0.1.0-beta.4
  - @nocobase/db-mssql@0.1.0-beta.4
  - @nocobase/db-mysql@0.1.0-beta.5
  - @nocobase/db-oceanbase@0.1.0-beta.4
  - @nocobase/db-oracle@0.1.0-beta.4
  - @nocobase/db-postgres@0.1.0-beta.4
  - @nocobase/db-sqlite@0.1.0-beta.5
  - @nocobase/db-testing@0.1.0-beta.1
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.2

### Patch Changes

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [fb7b576]
  - @nocobase/app-cli@1.0.0-beta.17
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/db-dameng@0.1.0-beta.3
  - @nocobase/db-kingbase@0.1.0-beta.3
  - @nocobase/db-mssql@0.1.0-beta.3
  - @nocobase/db-mysql@0.1.0-beta.4
  - @nocobase/db-oceanbase@0.1.0-beta.3
  - @nocobase/db-oracle@0.1.0-beta.3
  - @nocobase/db-postgres@0.1.0-beta.3
  - @nocobase/db-sqlite@0.1.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.1

### Patch Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.
- Updated dependencies [e123790]
  - @nocobase/app-client@2.0.0-beta.0
  - @nocobase/app-server@2.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.13

## 0.1.0-beta.0

### Minor Changes

- 299b35a: `@nocobase/app-testing/client` renders a page inside a started client application with `renderWithApp(ui, { plugins, namespace, route, server | fetch })`. The page reads the real `useApiClient()`, `useService()`, `useToaster()` and `useTranslation()` instead of mocks of `@nocobase/app-client`: the application registers the plugins' services and strict translations, mounts its React providers and Refine under a `MemoryRouter`, writes the client configuration into the document so `resolveAppUrl()` resolves under the server's mount path, and sends API requests to a server in process — an application from `createTestApp()`, with a session `cookie` from `signIn()` — or to the test's `fetch`, which `answerApi(handler)` builds from a function of `{ method, path, query, json }` that returns the response body. `services` registers stand-ins before the plugins start, toasts render as plain text and are listed by `toasts()`, and the application shuts down when the test finishes. The entry loads nothing from `@nocobase/db-testing`, so it runs under jsdom; `@nocobase/app-client`, `@nocobase/i18n`, `@nocobase/service-provider`, `react`, `react-router` and `@testing-library/react` are optional peers.
- 463a7a8: A new package of test fixtures for NocoBase applications and plugins. `createTestApp({ createServer })` from `@nocobase/app-testing/server` starts an application through its own standalone server — its own runtime, providers and plugins — on isolated test databases of its own, on the dialect `NOCOBASE_TEST_DB_DIALECT` selects and SQLite otherwise. It provisions one database per connection named, writes the configuration file that points the application at them, lets the application install its and its plugins' migrations and seeds on start unless `install: false`, keeps its storage in a temporary directory, and drops everything again on `close()`. `createAppTest()` is the Vitest fixture around it, one application per test file by default. `createTestAppConfig()` writes that configuration alone, and `./server` also carries everything `@nocobase/db-testing` exports. `@nocobase/app-testing/cli` carries `@nocobase/app-cli/testing` and `bindTestAppCommand()`, which runs a command that opens the application against the databases a test configuration names. The application runtime packages are optional peers, and the dialect packages follow `@nocobase/db-testing`'s rules.

### Patch Changes

- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [463a7a8]
- Updated dependencies [299b35a]
- Updated dependencies [463a7a8]
- Updated dependencies [21d274c]
- Updated dependencies [e44f49c]
- Updated dependencies [7f9450e]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [27f09bd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [be0fbbd]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [0b933b3]
- Updated dependencies [21d274c]
  - @nocobase/app-server@1.0.0-beta.33
  - @nocobase/app-cli@1.0.0-beta.12
  - @nocobase/app-client@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.17
  - @nocobase/db-mysql@0.1.0-beta.3
  - @nocobase/db-sqlite@0.1.0-beta.4
  - @nocobase/db-testing@0.1.0-beta.0
  - @nocobase/db-postgres@0.1.0-beta.3
  - @nocobase/db-kingbase@0.1.0-beta.3
  - @nocobase/db-oceanbase@0.1.0-beta.2
  - @nocobase/db-mssql@0.1.0-beta.2
  - @nocobase/db-oracle@0.1.0-beta.3
  - @nocobase/db-dameng@0.1.0-beta.3
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 0.0.1

Initial version.
