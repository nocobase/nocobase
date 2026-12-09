# AGENTS.md

Read the owning App's `AGENTS.md` and `<app-root>/.agents/skills/nocobase-app-plugin-development/SKILL.md` by path before implementation. The Skill comes from the App's installed `@nocobase/app-skills`; do not install a global copy or edit synchronized output. If missing, check the installed package and App upgrade guidance. In the NocoBase source repository, read the same Skill at `packages/app/app-skills/skills/nocobase-app-plugin-development/SKILL.md` and the repository's `.agents/rules/plugin-development.md`.

This is a NocoBase application plugin. It may live in an application workspace or be published for other applications. Use the host application’s public contracts and keep plugin implementation separate from application composition.

Editable UI is maintained in the UI Library. Install its components and blocks into this plugin's `client/` when needed; do not create a plugin-owned `registry/` or publish Registry recipes. Keep plugin runtime contracts in public exports and document the UI Library items consumers can install.

## Adding a dependency

Client imports use the package-local `#components/*`, `#hooks/*`, `#lib/*` and `#extensions/*` mappings in `package.json#imports`. Development resolves sources; the default targets resolve `dist/client`, and `publishConfig.imports` makes all published conditions resolve that compiled tree. Keep `components.json` prefixes aligned and add exact index mappings for directory entry points. Stable relative imports with `.js` extensions also work.

Where a package goes depends on who has to resolve the import, and there are three different answers.

| The import is reached from                  | Declare it in      |
| ------------------------------------------- | ------------------ |
| `server/` or `database/`, at runtime        | `dependencies`     |
| `client/`, as a value import                | `peerDependencies` |
| Tests, build scripts, or `import type` only | `devDependencies`  |

In the NocoBase source repository, `pnpm deps:check` enforces the server row. In an application workspace, run the plugin checks and the consuming application build.

### Why the client row is different

**A deployed server resolves its imports at runtime.** An application's `pnpm build` generates `dist/package.json` from `dependencies` and installs from it. A server import declared only as a devDependency resolves in every development checkout and is absent exactly once — on the deployed server, as a bare `Cannot find package` naming nothing that points back at this manifest.

**An installing application resolves your client imports at build time.** Your `client/` is not bundled by this plugin: `build` is `tsc`, so `dist/client/*.js` keeps its bare imports and the application's Vite build resolves them. That application has only what the published manifest declares, and npm does not publish `devDependencies` — so a client import left there fails with `Could not resolve "…"`. It will not fail here, because a workspace install links every devDependency into this plugin's own `node_modules`, which is why this mistake reaches a registry before anyone sees it.

**But that same server never requires a browser package.** Declaring one as a `dependency` would install it into every deployment, where nothing loads it.

`peerDependencies` is what satisfies both: the application installs one shared copy for its Vite build, while a deployment sets `autoInstallPeers: false` and installs none of them. One declaration is enough — pnpm installs and links a peer here, so this plugin's own lint, tests, and build resolve it without a second entry.

Do not mark such a peer `optional`. An optional peer is not auto-installed anywhere, including in the application that needs it, which is the failure this arrangement exists to prevent. `optional` means the consumer may legitimately not need the package at all.

So `hono` in `server/routes/` is a `dependency`, and `lucide-react` in `client/` is a peer. Shared runtime packages follow the peer rule below even in server code. A dynamic `import()` counts as a value import. A type-only import is erased from JavaScript but can survive in published declarations; if consumers must resolve it, declare the dependency or shared peer instead of relying on a devDependency.

### Prefer what the application already has

Before adding a client package, check the consuming application’s installed version. Reuse compatible versions so the application bundles one copy. Use `workspace:` only for packages included in the current workspace, and `catalog:` only when that workspace defines the corresponding entry.

### Runtime packages are peers, never dependencies

`@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, `@nocobase/queue`, `@nocobase/caching`, `@nocobase/authorization`, `@nocobase/repository-input`, and every other `@nocobase/app-plugin-*` carry process-wide state or host-owned contracts — service tokens compared by object identity, React contexts, the application's queue service. A second copy splits that state, and nothing warns: the install succeeds, the build succeeds, and at runtime a demonstrably registered service reports `Service "..." is not registered`.

Declare each as a `peerDependency` — the published compatibility contract requiring a host-provided package. One declaration is enough; pnpm installs a peer and links it into this package's own `node_modules`, so lint, tests, and the build resolve it without a second entry to keep in step. `pnpm peers:check` enforces the packages in its recorded list; review newly identified shared packages explicitly. The generator already emits this shape for the capabilities you selected.

## Where tests go

Tests live in `tests/`, never beside the source they cover, grouped by the source directory they cover: `tests/client/` for pages, components and client services, `tests/server/` for services, routes and permission boundaries, `tests/database/` for migrations and seeds, `tests/cli/` for commands, and `tests/project/` for files at the package root and the build. Shared data and helpers go in `tests/fixtures/` and `tests/helpers/`, which hold no `*.test.ts`. `vitest.config.ts` picks the environment by directory: `tests/client/` runs under jsdom and everything else under Node, so a test needs no `// @vitest-environment` line. A plugin generated without client code has only the Node project; add the `client` project from `@nocobase/dev-config/vitest/react` together with its first client test, along with the jsdom test packages a plugin generated with client code declares.

## Testing with a database

A test takes its fixtures from `@nocobase/app-testing` alone, never from `@nocobase/db-testing` or `@nocobase/app-cli/testing` directly: `./server` carries everything a database test needs, `./cli` carries the command runner, and `./client` renders pages, described under "Testing a page" below. A test that needs a database takes it from there rather than configuring one: `createDatabaseTest()` gives each test migrated databases, and `describeMigration()` is the test every migration needs, applying, rolling back and reapplying it. Both run on SQLite by default and on the dialect `NOCOBASE_TEST_DB_DIALECT` names otherwise, so do not import a `@nocobase/db-<dialect>` package, configure `dialect: 'sqlite'` or `':memory:'`, or assert with SQL only one database understands, such as `PRAGMA` or `sqlite_master`; assert on the schema with `expectCollection()`. `pnpm db-tests:check` at the repository root enforces this, and `pnpm test:db <dialect> --filter <this-package>` runs the tests on another dialect. The `database` capability generates `tests/database/migrations.test.ts` in this shape.

## Testing through an application

Use `createAppTest()` from `@nocobase/app-testing/server` for real sign-in, permissions and plugin integration. Pass a fixture application's `createStandaloneServer` that registers this plugin and its required dependencies, or add the integration case to the target application's suite. One application serves the file by default; select `scope: 'test'` for independent application data. Sign in through `@nocobase/app-plugin-authentication/testing` and cover anonymous, authenticated-but-denied and authorized access. A command that opens the application uses `createTestAppConfig()` and `bindTestAppCommand()` from `@nocobase/app-testing/cli`, with isolated storage and configuration disposal in `finally`. The `nocobase-app-plugin-development` Skill's testing reference provides complete fixture and command examples.

## Testing a page

A page test renders the page with `renderWithApp()` from `@nocobase/app-testing/client` rather than mocking `@nocobase/app-client`. Pass this plugin in `plugins`, as `plugins: [plugin()]` with the factory `client/plugin.ts` exports, so its service providers run and its locales load; a plugin left out registers nothing, and the strict translations fail on the first key it would have supplied. `answerApi()` answers the requests the page sends; return a `Response` for errors and unexpected requests. `services` registers a stand-in for another plugin's client service; do not also register the plugin whose service it replaces. The helper owns the memory router, so render `Routes` and child `Route` elements inside it and pass the starting URL as `route`. Host route guards need a target-application test too. `useToaster()` is a test toaster whose messages `toasts()` lists. A plugin generated with client code has `@nocobase/app-testing` and the jsdom test packages in `devDependencies`, so put page tests in `tests/client/`, which `vitest.config.ts` runs under jsdom.

## Contributing CLI commands

A plugin can add commands to an application's `pnpm nocobase`, and can ask an application to run a command during its `pnpm build` or `pnpm dev`. Both are declared in `cli/index.ts` through `defineCliPlugin`, and the `cli` capability generates that entry with one example command.

A command extends `AppCommand` from `@nocobase/app-cli`: it returns its result, throws `CommandError` on failure, and gets `--json` for free. By default a command is static tooling that reads and writes files and packages. One that needs the application creates it with `this.withApp(async ({ app }) => …)`, which always shuts it down again, and calls `app.start()` only when it needs every provider running. Work users trigger while the application serves is a server route or a job, not a command. The `nocobase-app-plugin-development` Skill's CLI reference has the full contract.

Build and dev hooks are for a plugin that has to produce something before the application can run. Declaring the step here rather than in each application's build script is what keeps it correct: it appears only where this plugin is registered, and disappears with it.

```ts
buildHooks: {
  afterServerBuild: [{ label: 'Build artifacts', command: ['pnpm', 'nocobase', '<topic>', 'build'] }],
},
```

A hook command is any executable with its arguments, already split — no shell, so no quoting to get right, and no `&&` or pipes. The stage names say what exists when the hook runs: `beforeBuild` (empty `dist`), `afterClientBuild` (`dist/client`), `afterServerBuild` (`+ dist/server`), `afterBuild` (the installed deployment tree), and `beforeDev` for `pnpm dev`.

## HTTP routes

Every route under `/api` follows the HTTP API design in the `nocobase-app-development` Skill, `references/http-api.md` — in an application at `.agents/skills/nocobase-app-development/references/http-api.md`, in the NocoBase repository at `packages/app/app-skills/skills/nocobase-app-development/references/http-api.md`. Read it before adding a route. The rules a plugin breaks most often:

- Paths start with this plugin's namespace, its package name without `app-plugin-` in camelCase and in its singular or plural form, and every segment is camelCase: `/notificationInApp/messages/{messageId}/markRead`, `/users/{userId}/disable`. Register fixed segments before a `/:id` sibling.
- Data endpoints from `defineRepositoryApiRoutes` are `POST /api/{name}/{action}`; an exposure name is a camelCase segment.
- Standard methods for reading and writing; any other operation is `POST` to `/{collection}/{id}/{verb}`. `GET` never changes data.
- Success is `{ data }`, or `{ data, meta }` for a list.
- Failure is `throw new ApiError({ status, reason, domain, message })` from `@nocobase/app-server/router`, with this plugin's namespace as `domain`. Never write an error body by hand.
- Input is validated with zod through `apiValidator(target, schema)` from `@nocobase/app-server/router`, after the permission middleware; the handler reads only `context.req.valid(...)`.
- Every route declares itself for the application's API document with `describeRoute()` from `@nocobase/app-server/router`, after its authentication and permission middleware and before its validators: `tags` is this plugin's name in PascalCase, `summary` an English verb phrase, `operationId` the namespace, a verb and the resource in camelCase (`schedulerListOccurrences`). Responses use `dataResponse()`, `listResponse()`, `emptyResponse()` and `apiErrorResponse(status)` for each status the route can actually produce. Do not list `400` for input validation: a route that uses `apiValidator` gets the `400` automatically. List `400` yourself only for another reason, such as a failed precondition. `apiErrorResponses` is `401`, `403` and `500`, for an authenticated route with a permission check; otherwise list each status the route can return with `apiErrorResponse(code)`.
- Schemas live in `server/routes/schemas.ts`. A schema several routes share carries `.meta({ ref: '<PluginName><Thing>' })`, public fields carry `.meta({ description })`, and a response schema is annotated with the service's view type, `z.ZodType<OrderView>`, so it cannot drift from what the handler returns.
- A route reached without a credential declares `security: []`. Hide a route with `describeRoute({ hide: true })` and a one-line comment only when it serves the application's shell or build, is a browser-only flow such as an OAuth callback, is a documentation route, is a transport such as a WebSocket upgrade, or is a fallback router registered only while the plugin is unconfigured. Everything else, administrative routes included, is documented.
- Data endpoints are documented without a declaration; a field an exposure adds to every returned record goes in its `computedFields`. Routes on the authorization dispatcher are registered as `authz.routes.add(path, createRouteHandler(router))`, with `createRouteHandler` from `@nocobase/app-plugin-authorization/server/extension`; they are documented automatically and checked like any other route. A plugin with its own runtime dispatcher, a catch-all that hands each request to a router chosen at request time, registers each router with `addApiRouter({ owner, prefix, scope?, router })` on the service `apiDocsToken` resolves to, `scope` being the sub-path below `prefix` the dispatcher forwards to that router, and a target that is not a Hono router with `addUndeclaredApiRoute({ owner, method, path, reason })`, which is always reported as undeclared.
- Never declare `hono-openapi`; `pnpm peers:check` fails a plugin that does.
- Tests start the routes and expect `findUndeclaredApiRoutes()` and `findApiDocumentSchemaProblems()` from `@nocobase/app-server/router` to be empty. In the NocoBase repository, `pnpm openapi:check` starts each template on a SQLite test database and fails on an undeclared route, missing `tags`, `summary` or `operationId`, a duplicate `operationId` and schema problems, printing how to fix each one.

To learn what an application and its other plugins already serve, read the API document instead of their route sources. A running application serves Swagger UI at `<origin><APP_BASE_PATH>/api/swagger/docs` and the JSON at `<origin><APP_BASE_PATH>/api/swagger`, to a signed-in session or an API key created with `POST <APP_BASE_PATH>/api/apiKeys`:

```bash
curl -H "x-api-key: <key>" http://127.0.0.1:13000/main/api/swagger
```

`/main` is the application's `APP_BASE_PATH`. Without a valid credential the routes answer `401`; an application with no access check registered, such as one without the authentication plugin, answers `404`.

## Business permissions

Declare what a role may be granted in `shared/access.ts`, the one typed source the server registers from and the client reads: the pages, the settings items, and the business actions with how each action's records relate to a user. Register them with the authorization plugin from a provider's `boot`: settings items with `authz.settings.add`, and the businesses as a resource type of the plugin's own (`authz.resourceTypes.add({ type, items })`, the type being every business id's prefix, `crm` for `crm.deals`), each item with a title and a one-line description in the plugin's namespace. An action whose records relate to users is registered once per level, each its own action (`edit.related`, `edit.all`), so a grant names the level and the highest one held counts; an action without related records is registered as itself. Place every business and settings item in the permission workspace with `authz.ui.sections.add` and `authz.ui.place`. The application keeps the roles and resolves what a level reaches; the plugin keeps no list of another plugin's actions.

## Before you finish

```bash
pnpm --filter <this-package> lint
pnpm --filter <this-package> typecheck
pnpm --filter <this-package> test
pnpm --filter <this-package> build
```

Every server route owns and tests its own authentication and authorization boundary; mounting under `/api` authenticates nothing. Keep declarations, exports, dependencies, tests, README, and Plugin Skills aligned when capabilities change.

Read the host project’s root `AGENTS.md` for application development and verification. App-local plugins live in `packages/`; register the exported Client, Server and CLI entries in the host application after linking its workspace dependency.

## Migrations and seeds

A plugin's migrations and seeds live at `database/migrations` and `database/seeds`, declared in `server/plugin.ts`:

```ts
database: {
  migrations: './database/migrations',
  seeds: './database/seeds',
},
```

They are not laid out the way an application's are. An application puts them under `database/<connection>/`, one directory per configured connection. A plugin declares one set with no connection segment, because a plugin's tasks run against the installing application's default connection and only that one: it cannot know which additional connections an application defines, and cannot target one.

Two consequences follow, and both surface in someone else's application rather than here.

**A migration name must be unique across the whole application.** The runner flattens every source — the application's own directory and each registered plugin's — and rejects a duplicate name outright, which fails the run for everyone rather than only for the plugin that introduced it. Derive names from this package instead of using a bare timestamp.

**Ordering is by name across all sources.** Migrations from this plugin and from the application interleave in plain name order; they are not grouped by owner and this plugin's are not applied as a block. A migration here cannot assume anything an application's own migrations created, and the application's cannot assume this plugin's.

Execution history records this package name alongside each migration, so history stays attributable per plugin even though the run is shared.

Keep migrations self-contained and immutable once merged. Use `builder` for structure and `query` for data.

**A merged migration is never edited; the schema changes incrementally.** This plugin is published, and an installation records each migration as executed and never runs it again, so an edited migration leaves existing installations on the old schema while fresh ones get the new one. Leave a merged migration's file untouched, its formatting and comments included, and add a new migration that sorts after it and takes an installation from what the earlier migrations left behind to the target. Test that upgrade path with `describeMigration()`.

A seed is data the installing application needs in order to run. Sample or demonstration data is not: declare it as `defineSeed({ name, sample: true, run })` in the same `database/seeds`, or, when it has to go through other plugins' services, register it from a service provider's `boot()` on `sampleDataToken` from `@nocobase/app-server/sample-data` with a `name` prefixed by this package. Outstanding samples load when the application enables `app.sampleData`. Disabled samples leave seed history untouched. A plugin's configuration section maps its environment variables in `env` with a `description` and, where it applies, `secret`, `required`, `generate` or `firstStartOnly`, so `pnpm nocobase config variables` can tell a deployment what to supply.

## Server resource base and database builds

Every Server plugin declaration requires an absolute `baseDir`. In `server/plugin.ts`, calculate it with `path.resolve(import.meta.dirname, '..')` using `node:path`. Migrations, Seeds, and Jobs resolve only relative to this directory; the same declaration under `dist/server` resolves compiled resources. Keep source and published exports aligned.

After compiling database tasks and finishing JavaScript rewriting, run `nocobase-db-manifests` from `@nocobase/dev-config`. Publish the generated `.manifest.json` alongside the marked JavaScript in each migrations and seeds directory. Do not edit historical migration sources or bypass checksums to accommodate compilation differences.

The application must explicitly provide required shared server peers in its production dependencies because deployment disables automatic peer installation. Peer ranges must be compatible; the declaration alone does not guarantee one module across incompatible installed versions.

## Contract

Status: draft for review, incubated in NocoSupport. Change it here first, then in the code.

This plugin keeps one record per connection to an external integration and everything every integration needs around it. An integration plugin (Discord, GitHub, Jira, ...) depends on it and supplies only what is particular to its integration. An integration plugin never declares its own credentials table.

### Tables

- `connections`: `id`, `integration` (the integration's id, such as `discord`), `name` (what code, logs and messages call it; the integration's id when a create leaves it out, and never typed on the settings page), `enabled`, `settings` (JSON the integration validates), `secrets` (one sealed JSON document of the integration's secret fields, purpose `connections.<integration>`, AAD the row id), `identity` (JSON the last successful test returned, such as the bot's id and name), `capabilities` (JSON list of what the connection is switched on for; null means the integration's defaults) and `capabilityChecks` (JSON, what the last person's test found of each: `ok`, `missing` with the permissions named, or `unverified`; reset when the capabilities change), `state` (`off`, `ok`, `error`), `lastError`, `checkedAt`, `failures` (consecutive failed runs), `pausedUntil`, `createdAt`, `updatedAt`. Indexed by `integration`. The plugin registers the table with the secrets service, so `secrets rotate` reseals it.
- `connectionRuns`: one row per test, sync or pull: `id`, `connectionId`, `kind`, `state` (`running`, `succeeded`, `failed`, `skipped`), `startedAt`, `finishedAt`, `error`, `counts` (JSON). Pruned after 30 days.
- `connectionWebhookEvents`: the durable inbox. `id`, `connectionId`, `externalId` (the integration's delivery id when it has one), `headers`, `body`, `state` (`pending`, `handled`, `failed`), `attempts`, `nextAttemptAt`, `claimedUntil`, `lastError`, `receivedAt`, `handledAt`. Unique on `connectionId` and `externalId`, so a redelivered event is stored once.

### Server

- `integrationsToken`: the registry an integration plugin adds itself to from its provider's `boot()`:
  - `id`, `secretFields`, `settingsSchema` (zod);
  - `test(context)`: checks the credentials against the integration and returns `identity`; it is also the credential check run before every scheduled run;
  - optional `capabilities` (`{ id, default? }`, on by default) and `checkCapabilities(connection, capabilities)`: what a connection can be switched on for, and the check of what each needs, run after a successful test a person asks for (not before scheduled runs); a throw marks them all `unverified`. The integration enforces a capability itself (`hasCapability(connection, id)`); an id it does not declare is refused (`UNKNOWN_CAPABILITY`, 400);
  - optional `webhook`: `verify(request, connection)` checks the signature or one-time state and returns the event's `externalId`, or refuses; `handle(event, connection)` runs later, from the inbox;
  - optional `start(connection)` and `stop(connection)`, for integrations that hold a long-lived connection such as Discord's Gateway. The plugin calls them on application start and shutdown and whenever a connection is enabled, disabled or changed.
- `connectionsToken`: the service integration and business code use:
  - `list(integration)`, `get(id)`, `open(id)` (settings with secrets unsealed, server only);
  - `run(id, kind, work)`: records a run. Only one run per connection at a time; a second one is recorded as `skipped`. After consecutive failures the connection is paused with backoff (1, 5, 15, 60 minutes) and the error shows on its settings page. A success resets the count.
  - `onChange(listener)`.
  - `receive(connectionId, request)`: verifies and stores a webhook request exactly as the public route does, for an application that keeps an older address an integration was already configured with and forwards it here.
- Webhook route: `POST /api/integrations/connections/{connectionId}/webhook`, public, verified by the integration. It stores the event and answers at once; a job drains the inbox with the same backoff, so nothing received is lost when handling fails.
- Settings routes: list, create, update, delete, `POST /api/integrations/connections/{id}/test`, the runs of a connection and `GET /api/integrations/connections/{id}/webhook` (whether its integration takes webhooks, the path under the public base path, last received, pending and failed inbox counts and the latest failure), all behind the `integrations.manage` settings permission.

### Client

- A System settings page, Integrations › Connections: one card per connection, titled by its integration with the integration's mark (the `icon` its form registers) and, at its top right, solid tags for what the integration's connection is for (the `purposes` its form registers: `messaging` shows as Chat, `issues` as Issues, `pullRequests` as Pull requests, `code` as Code, any other id as written; a form's `purposeTitles` gives the integration's own name for one, such as Jira's work items), its state as the card's first line, the account it is signed in as, under the label its form registers as `account` (such as Bot) or Account without one (every card has the same lines), its state (connected once a check has passed; one never checked shows as not checked), pause and failures in a row, when it was checked, its last error, and one button at its foot, Manage for an editor and View for a reader, a full-width outline button like an unconnected integration's Connect. That button, and nothing else on the card, links to the connection's own page at `:connectionId` below the list, a child page that covers it, centred at the application's page width (`max-w-page`), whose breadcrumb declares the connections list and then the integration by name (a shell that anchors a declared trail at a page of its route trail keeps the levels above that list): headed by the integration's mark and name with its purpose tags after the name, what the integration is on the line below from the page's edge. Below the header is the connection's state line (state, account, and failures, a pause or the last error only when there are any) with, for an editor, the enabled switch (saved with the form) at its end, then tabs: Connection first, then a tab titled by each section a plugin registers through `integrationTabsToken` for one of the integration's purposes (the messaging plugin's Chats; where the integration declares capabilities, only while the saved connection has one of them switched on, so a connection with chat off shows no Chats), in the order the integration declares those capabilities, then Runs, unless the integration's form registers `runs: false` because nothing of it is scheduled. A page with only the Connection tab shows its card without tabs. The open tab is kept in the address as `?tab=<id>` (none for Connection), so a reload or a shared link opens it, and every tab's panel stays mounted while another is open, so a typed change survives a look at the runs. A tab's trigger counts what failed in red after its title: Runs the connection's consecutive failures, a registered section what it reports through `onAlerts(count)`, so a problem shows without opening each tab. The Connection tab holds the connection's card: the integration's form (its fields two to a row on a wide screen, its setup steps across both and folded once the connection is saved), for an integration that takes webhooks a Webhook section with the address to copy (a form whose definition sets `webhookInForm` places it itself with `IntegrationWebhookSection`, optionally with its own `description` of what the webhook brings and what happens without it (how to add it belongs in the setup steps), the secrets its webhook is signed or verified with inside it, so an editor sees one section; before a save it says the address follows), and on a muted strip at the card's foot, set apart by a rule, from its start, Save connection, Test connection and Disconnect (confirmed first, and returning to the list once done); and Runs, a card that, for an integration that takes webhooks, opens with what the webhook inbox holds once a delivery has arrived (when one last arrived, how many wait or failed, the last failure's reason; deliveries are not runs, and before the first one the webhook is not set up, so nothing shows), then its runs other than tests (the route leaves them out: how the last test went is the connection's state, in the connection's card), each marked by an icon for how it ended with what it counted in words (the links a sync read, and those it lost when there are any; any other count as its key and number), the newest first, ten to a page with how many there are and previous and next page buttons (the route takes `page` and `pageSize`, at most 100, and answers `meta` with `page`, `pageSize` and `total`). A reader sees the same tabs without the form. Saving an enabled connection, new or edited, tests it at once and says whether it connected. A test checks what is saved, so while the form has unsaved changes (settings, typed secrets or the enabled switch) Test connection is disabled and the foot says to save first. A save dispatches `nocobase:form-submit` (`FORM_SUBMIT_EVENT`), bubbling from the form, with `detail.phase` `start` before it and `end` a task after it ends, the event the leave guard of NocoBase templates from 2.0.0-beta.11 listens for, so the navigation a save makes (a new connection to its page) does not ask to discard; a successful one also dispatches `nocobase:form-saved` (`FORM_SAVED_EVENT`), the event earlier templates listen for. Every integration whose plugin is enabled has a card even before it is connected: a dashed card marked not connected, whose Connect links to the integration's connect page at `connect/:integration`, laid out as a connection's page: the same header, a state line saying not connected with the enabled switch at its end, and the tabs the connection will have (the sections for the capabilities on by default, then Runs) shown but disabled until it is saved, the Connection tab holding its card with Save connection and Cancel; once saved it is replaced by the new connection's page. Cards follow the order the integrations are registered in, an integration's connections together. There is no separate Add button: an integration is connected from its card, and the page offers no second connection to an integration that has one, though the API allows it. When no integration plugin is registered, the page says so. The form has no name field: the page names a connection by its integration and account, so a bot's name comes from its token.
- Where an integration declares capabilities, the Connection card opens with a switch for each (titled as its purpose, with the line the form registers in `capabilityDescriptions`, and, once saved on and tested, what the test found: permissions in place, the missing ones, or could not be verified; nothing before its first test); a switch is an unsaved change like any other and is saved with the form, a new connection starting from the integration's defaults. The form receives the switched-on ones as `capabilities` to tailor its setup steps. The card's and the header's tags are then the switched-on capabilities rather than the form's `purposes`, a tag whose permissions are missing marked; a reader sees the capabilities and their checks without switches. A test or a save whose test finds a permission missing says so in a warning. An integration that declares no capabilities, such as a channel webhook that can only post, shows its form's `purposes` in the same place as capabilities always on, each with its `capabilityDescriptions` line, for an editor a switch on and locked, and no check, so every connection's page says what it does.
- A form may name a `family` (`{ id, title }`) shared with other integrations that are the same service connected another way, such as a chat service's bot and a channel's webhook: while two or more of the family have no connection, they share one card named for the service, whose Connect is a menu of the ways, each with what it is for; one alone has its own card, and once one of them is connected the others offer no card. A family's integration is named by the family on its cards, its connection's and connect pages and their breadcrumb; its form's `description` says which way it is.
- An application may group the page and add cards to it through `integrationsPageToken`: `addGroup({ id, title, description?, purposes })` gathers under a heading the connections whose purposes it names (switched-on capabilities, or the form's `purposes` where the integration declares none) and the integrations not connected yet by their `purposes`, a connection with purposes in two groups having a card in each, and what no group takes under Other, in the order the groups were added, `id` being the section's anchor (`#id` in the address scrolls to it once the cards are drawn); `addCard({ id, group, position?, Component })` puts a card of the application's own in a group, before its connections (`start`) or after them (the default), for something it connects that is not a connection integration. Such a card is drawn with the exported `IntegrationsPageCard`, the frame every connection's card uses, and renders nothing for a viewer who may not open what it leads to; a group whose cards all render nothing is hidden. Without a group the page is one list, as before.
- An integration plugin contributes its settings form through the client registry this plugin exports. Required fields carry the same mark: `IntegrationSecretInput` with `required`, or `IntegrationRequiredMark` in another field's label beside an input marked `required`. Secret fields are write-only: the form shows whether a value is set, never the value. A secret the person chooses and enters on the integration too, such as a webhook's signing secret, offers Generate (`generate`): a random value, 32 bytes as hex, shown with Copy until it is saved or typed over, after which it is write-only like any other.

### Not in this plugin

Anything an integration does with its data. Messages belong to `@nocobase/app-plugin-messaging`; issue sync, device pulls and collectors belong to their integration plugins and the business that uses them.
