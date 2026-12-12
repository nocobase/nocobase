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

Status: draft for review. It started as the connections plugin incubated in NocoSupport (`9ecd505a`); changes made there since are compared and carried over until NocoSupport uses this package. Change the contract here first, then in the code.

An integration is what an application uses a third-party service for, such as Gmail for mail. A card is the external service, the platform whose console issues the credentials (Google, Microsoft, Feishu); a protocol no vendor owns (IMAP/SMTP, SAML) is a card of its own. What the service is used for (mail, sign-in, notifications) is the card's tags (`purposes`) and its page's tabs, one per kind, each with its own configuration and Enabled switch: enabling Google for mail does not enable it for sign-in. A plugin declares the cards it adds to in its manifest (`nocobase.integrations`), registers on the server what it keeps (`integrationsToken`) and on the client its settings form (`integrationFormsToken`); the integration names its card as its `family`, the manifest entry's `id`, and its id never changes once connections are saved under it. Several plugins may declare and register on one card. A saved configuration is a connection. An integration plugin never declares its own credentials table.

### Contract package

What a plugin registers through is `@nocobase/integrations`, not this plugin: `./server` holds `integrationsToken`, `connectionsToken`, `integrationConfigStoreToken` and the types they take and answer; `./client` holds `integrationFormsToken`, `integrationTabsToken`, `integrationsPageToken`, the form, tab, card and action types, the views the API answers and `IntegrationUi`. This plugin binds every token and re-exports the contract under its own paths (`./server`, `./server/tokens`, `./client`) for code written against them. A plugin that registers an integration declares `@nocobase/integrations` as a peer, never this plugin, and registers only when `container.has(...)` finds the token: an application without this plugin binds none, and the plugin works on without it. That keeps the dependency one way, so a plugin this one depends on, such as Authentication, can register too. `@nocobase/integrations` is identity-sensitive (its tokens are compared by identity), so it is a peer wherever it is declared and every application lists it once.

### Tables

- `connections`: `id`, `platform` (the integration's id, such as `mail-gmail`; the column keeps its first name), `name` (a named configuration entry's name, set when it is created and never changed; otherwise the integration's default name or id), `enabled`, `settings` (JSON the integration validates), `secrets` (one sealed JSON document of the secret fields, purpose `connections.<integration>`, AAD the row id), `identity`, `capabilities`, `capabilityChecks`, `state` (`off`, `ok`, `error`), `lastError`, `checkedAt`, `failures`, `pausedUntil`, `createdAt`, `updatedAt`. Indexed by `platform`. The table is registered with the secrets service, so `secrets rotate` reseals it.
- `connectionRuns`: one row per test, sync or pull, pruned after 30 days.
- `connectionWebhookEvents`: the durable inbox, unique on `connectionId` and `externalId`.

### Configuration

- An integration with `config` (`{ path, entries?, defaultName?, fixed? }`) keeps its connections in the application configuration: one at `path`, or with `entries: 'named'` one per name at `<path>.<name>`, each `{ ...fixed, ...settings, ...secrets, enabled }`. Names are configuration key segments, unique under `path` including the configuration files' entries.
- Every value the plugin writes carries `enabled`, always: `true`, or `false` for a disabled connection, which keeps its whole entry (settings and secrets) rather than being left out, so a store that writes `config.yml` itself can disable an entry without losing its credentials. The section holding `path` declares it applied live in its rules (`apply`, such as Mail's `apply: { 'providers.**': 'live' }`); otherwise the configuration holds what the page saves until a restart, and the plugin logs a warning naming the held paths. Every consumer of a configuration-backed integration treats `enabled: false` as not configured, and an entry without `enabled` (written by hand) as enabled; the application's rules for the section accept `enabled` on every entry. The connection's switch wins over an `enabled` among its settings; `fixed` never names `enabled` (registering one that does throws). `validateConfig` receives the entry without `enabled`, and checks a disabled entry too. A configuration file's entry with `enabled: false` shows as Disabled.
- `attachIntegrationsConfig(config)` adds a configuration source after the ones loaded before it (`config.yml`), whose `read()` answers the overlay of this `AppConfig` (kept in a `WeakMap`, never a module singleton), so precedence is code defaults < `config.yml` < the page < environment variables. The plugin fills the overlay from the store when it boots, again when an integration with `config` registers later, and after every change made through the page or `connectionsToken`, then calls `reload()`. A reload refused by the configuration's rules puts the change back and answers `INVALID_CONFIG` with the issues by field; `validateConfig` refuses a value the same way before it is applied. Without the call the plugin works and logs that saved configuration is not applied.
- The configuration files' and code defaults' entries under `path` carrying `fixed` are listed read-only with their source (the files from what the source's merge receives, the code defaults from `AppConfig.layers()`); fields set by loaded environment variables under `path` are reported for the form to lock.
- `IntegrationConfigStore` is the store behind this; the only implementation in this release is the `connections` table. Nothing the API answers carries a secret value.

### Catalog

`GET /api/integrations/catalog` reads `nocobase.integrations` from every plugin the application declares or registers, through the Plugins page's `FoundationPluginCatalog` (installed packages in a source checkout, the build's `developmentPlugins` snapshot in a deployment), one entry per plugin and card, with whether its plugin is enabled and the packages that register it, the plugins it needs first included. Icons (SVG) and prompts (Markdown per locale) are read only from inside the package and at most 64 KiB. The page merges the entries of one `id`: title, description and icon from the first entry that has one in package name order, purposes the union of all. A card is enabled while any plugin declaring it is registered; an integration whose `id` or `family` equals the card's `id` is on it.

### Server

- `integrationsToken`: `register({ id, family?, secretFields, settingsSchema?, config?, validateConfig?, usage?, clientContext?, test?, capabilities?, checkCapabilities?, webhook?, start?, stop? })`. Without `test` there is nothing to test: `POST .../test` answers `TEST_NOT_SUPPORTED` and a saved, enabled connection shows as configured.
- `connectionsToken`: `list`, `get`, `open`, `create`, `update`, `remove`, `test`, `run`, `receive`, `onChange`, `canSeal`, as before.
- Routes, tag `Integrations`, all behind the `integrations` settings item (`read` to see, `manage` to change and test) except the public webhook, which its integration verifies.

### Client

- System settings › System › Integrations at `/settings/integrations`: one card per external service, its kinds together, enabled cards first and then by title; a card none of whose declaring plugins is registered is a dashed Not enabled card with How to enable (the register command, or the manifest's prompt with `{{registerCommand}}`, `{{appName}}`, `{{origin}}` and `{{basePath}}` filled in; one section per plugin when several declare it). A card's state is Not connected, Configured (nothing to test), Connected, Error or Disabled. A card with one kind shows its state, and a named integration's counts its connections and what depends on them (`usage`); a card with several has a line per kind, named by its purpose (or its title where two kinds share one), with its state and those counts. A purpose only an unregistered declaring plugin brings shows as a muted tag. Its button, Connect, Manage or View, leads to `:integration`.
- Above the cards, All and every purpose they show, once there are two; the choice is the address's `purpose` (`?purpose=mail`). A card shows under a purpose it is tagged with; an `addCard` card under the `purposes` it declares, and without any only under All.
- An integration's page: a tab per kind, titled by its purposes (its form's title where another kind of the card shares one, or it names none), even when it is the only one; a tab marked Not enabled for each plugin that declares the card but is not registered, titled by the purposes it declares, saying how to enable it; then the tabs registered for it. Only a kind that names no purpose, with nothing beside it, has no tab bar. A kind's tab holds a single connection's page (the connection, registered tabs, Runs) or its form until it is saved, or a named integration's switcher of its names with Add another, the new entry's name field defaulting to `defaultName`. Inside a kind's tab a single connection's own tabs are a segmented control below its state line, never a second tab bar alike; without the tab bar they are the page's. The open tab is the address's `tab`, and a single connection's own inside a kind's tab its `section`; the first of either is left out of the address, and changing the kind's tab drops `section`. The files' entries show read-only with their source; locked fields name their variable; deleting an entry in use asks first.
- The Enabled switch of a saved connection saves itself as soon as it is switched, sending `enabled` alone (`PATCH`), never the form's unsaved changes, which it neither sends nor discards; it is not one of the form's unsaved changes nor inside the `<form>` a leave guard watches. Disabling one in use asks first with the form's `usage.warning`, and cancelling leaves it on. It cannot be switched again while it saves; a refusal puts it back and says why, and a success says so and reads the connection again (enabling one that tests tests it, as a save does). A new connection's switch is part of its form, sent with its first save. Readers, and the files' entries, have no switch.
- What a kind is for is said by its tab, and whether it is on by its Enabled switch, so the form of an integration with `config` shows no Capabilities section. One without `config` that declares no capabilities shows its form's purposes there as capabilities locked on, as before.
- Every form, action at the foot of a card, tab and added card gets `ui` (`IntegrationUi`), the page's own pieces: `SecretInput`, `RequiredMark`, `CopyField`, `SetupSteps`, `WebhookSection`, `ActionLink`, `PageCard` and `linkWithin`. A plugin draws with them instead of importing this plugin's components, which stay exported for an application that imports this plugin anyway.
- The foot of an entry's card is the page's: Save, Test where the integration tests, Delete, then the actions the form adds, and Cancel for a new entry. Save and Delete read Save and Delete for an integration with `config`, whose entry is a configuration that Delete removes (its question says so), and Save connection and Disconnect otherwise. A form's `actions` changes them: `save` and `remove` each take `{ label }`, or `{ Component }` drawn in the button's place, and `remove: false` leaves Delete out. `actions.extra` lists components drawn after them in that order, on an editor's card, a reader's and a configuration file's read-only entry alike; each decides what it draws and whether, returning `null` for nothing. Every one gets `IntegrationActionProps`: `mode` (`create`, `edit`, or `view` for a read-only entry), `integration`, `connection`, `entry` (a file's entry), `name`, `saved`, `enabled`, `editable`, `unsaved`, `busy`, and the page's own `save()` (the form's checks, secrets and the leave guard's events, as Save) and `remove()` (its question and deletion, as Delete), each null where the entry cannot be saved or deleted there, and `ui`. `ui.ActionLink` is a text link for such an action, routing within the application with `to` and opening `href` in a new window with `noopener`; nothing requires it.
- `integrationTabsToken`: tabs by `integrations` (ids or family ids) or `purposes`. `integrationsPageToken`: `addGroup` and `addCard` (`group`, `position` and `purposes` optional). The plugin adds no group.

### Not in this plugin

Anything a service does with its data, which belongs to the plugin that uses it, such as Mail's accounts and messages.
