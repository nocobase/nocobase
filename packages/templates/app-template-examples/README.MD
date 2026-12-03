# NocoBase 3 Examples

A full-stack NocoBase 3 application. The server runs on `@nocobase/app-server` and the browser client is React with shadcn/ui and Tailwind CSS.

You own everything in this directory. Add pages, API routes, database tables, and business logic directly here — this is your application's source code, not a framework you extend from the outside.

This is the examples template, based on `@nocobase/app-template-default`. It is a standalone application with its own database and configuration. Default provides a clean starting template with product capabilities and no example plugins.

The homepage links to article management, repository queries, CRM, orders, file management, and routes. Additional registered plugins demonstrate services, queues, scheduled jobs, record lifecycles and the office processes built on them, realtime, CLI commands, and Skills. Plugin demonstrations remain in their own packages under `packages/examples/`; the article page demonstrates application-owned development.

Examples retains Default’s Users and API Keys integration alongside its demonstrations. Users lists direct Authorization Permission Sets as application roles; authenticated default access remains separate. API Keys is configured in both authentication factories. As an already built application, Examples registers the prepared Users and Roles and permissions pages that Default can enable as business capabilities are developed. Used configurable capabilities include their administration surfaces as part of feature delivery. Keep these product integrations aligned with Default.

## Upgrade this application

Ask the application agent to upgrade NocoBase using the application-local [template upgrade Skill](.agents/skills/nocobase-app-upgrade/SKILL.md). This is the supported version-selection and three-way source reconciliation entry point. Before merging, read the selected target package’s `AGENTS.md`, this section and the upgrade Skill from its declared `@nocobase/app-skills` dependency, even if the application still has an older Skill. Fetch and inspect that guidance without first installing it.

Complete the target’s requirements in that same upgrade: reconcile dependencies, copied template and Registry sources, application-owned table/card consumers and translations while preserving business customizations, grants, records and executed migrations. For list feedback, follow the target Skill’s `references/list-feedback-upgrade.md`. Do not finish with only a version bump, dependency update or Skill sync. Missing targets, unresolved business conflicts or failed acceptance stop completion; confirm `defaultTemplateVersion` only after the checks pass. See the target Skill’s `references/versioned-upgrade-verification.md` for package integrity records and verification after publication.

## Plugins page

Open `/settings/plugins` relative to this application's mount path to see which plugins the application uses, their versions and states, and the commands that enable, update or disable each one. Examples registers `@nocobase/app-plugin-foundation` on Client and Server. The page and its `GET /api/foundation/plugins` endpoint require the «Plugins · View» settings item (`foundation.plugins` / `read`); root has it, and other roles see neither the menu entry nor the data without it. The earlier `/settings/foundation` and `/settings/capabilities` addresses open this page.

## Create an examples application

After this template and the updated scaffolder have been published:

```bash
pnpm create @nocobase/app my-examples --template examples
```

Before publication, from the source repository root:

```bash
pnpm --filter @nocobase/create-app build
node packages/tools/create-app/bin/run.js my-examples --template ./packages/templates/app-template-examples
```

The scaffolder creates an independent configuration and database. Never copy another application's `config.yml`, `.env`, `storage/`, or generated `dist/` into this template.

Article migration and seed sources create six articles on a fresh managed default connection. Every signed-in user can view, create, and edit all articles. Article pages and APIs do not participate in permission-set authorization. Other examples retain their plugins' authorization policies. The article API follows the HTTP API rules: `GET /api/articles` takes `q`, `status`, `page` and `pageSize` and answers `{ data, meta: { page, pageSize, total } }`, `POST /api/articles` answers `201` with the created article, and `PATCH /api/articles/{articleId}` updates the fields it is sent. Article ids are strings.

Every `/api` route the application writes declares itself for the API document that signed-in users and API keys read at `/api/swagger/docs`. `server/routes/articles.ts` shows the pattern: `describeRoute()` from `@nocobase/app-server/router` with the application's `Examples` tag, a summary, an `operationId` such as `examplesCreateArticle`, and the responses through `dataResponse()`, `listResponse()` and `apiErrorResponse()` for each status the route can produce; `apiValidator()` validates the query, path and body and documents them along with the `400` it answers, so a route lists `400` itself only for another reason; the response schemas live in `server/routes/schemas.ts` with `.meta({ ref })`. The public `GET /api/example` declares `security: []`, and the stand-ins that answer `503 DATABASE_UNAVAILABLE` while no database is configured are hidden with `describeRoute({ hide: true })`. Data endpoints such as the analytics and CRM exposures are documented by the framework without a declaration. `tests/server/openapi.test.ts` starts the whole application and checks that every route is declared, every `operationId` is present and unique, and `findApiDocumentSchemaProblems()` finds nothing.

Business lists reuse the template's standard `DataTable` and companions from `#components/data-table`. The template declares the compatible TanStack Table v8 dependency and provides controlled server pagination/sorting; application agents should not generate an independent table engine. See the [table guide](.agents/skills/nocobase-app-development/references/frontend/references/table.md).

## Agent example

The Agent panel, its ✦ header button, the conversation page and the System settings › AI pages come from `@nocobase/app-plugin-agents`, registered in `client/plugins.ts`. Open **System settings › AI › Model services** to configure a service and enable a chat model, then open the ✦ header button, press Cmd/Ctrl+J or use the homepage Agent card. The **AI examples** navigation group holds the demonstrations that ask the Agent from a page. [OnlineAgent usage and verification](online-agent.md) explains model configuration, permissions, saved history and the distinction between the local HTTP fixture and a real model service.

## Customers and contacts example

Open **Customers and contacts** to practice protected relation search, paging and association changes, then assign one status or owner to selected customers on the current page. The [setup and reset guide](docs/customer-contacts.md) includes fictional accounts, native permission boundaries, partial-result semantics, test commands and adaptation checks.

## Internationalization example

Open **Internationalization** from the homepage or sidebar (`/i18n-examples`, relative to the application's mount path). Like the other protected examples, this page requires sign-in and its page permission; administrators can explore it directly.

Choose a count of 0, 1, 2 or 5, or enter a non-negative safe integer. Switch between English and Chinese from the account menu: English changes between `item` and `items`, Chinese keeps `个项目`, and the selected count survives the switch. The keys belong to the application in `client/locales/` and use `_one` and `_other` with `t('i18nExamples.itemCount', { count })`.

The fallback table runs deliberately incomplete resources in a page-local `I18nRuntime`, following the current language → application default → `en-US` chain. Switch to Chinese to see the English-only message fall back; the source column reports the language actually used. A key absent from all resources displays `defaultValue` when provided and the key itself otherwise. These fixtures live in `client/pages/i18n-examples/demo.ts`; they do not delete application translations, weaken `AppResource`, register another language picker, or change global resources.

The regional comparison formats the same number, USD amount and fixed UTC timestamp for `zh-CN`, `en-US` and `de-DE` using `Intl`. It performs no currency conversion and does not add German to the application's language list. This example covers regional formatting; it does not demonstrate RTL layout.

## Maintain this template

Keep framework files aligned with Default: the `package.json` scripts that call `nocobase`, runtime composition mechanisms, the `cli/plugins.ts` composition root, shell, theme and development guidance. Keep the examples homepage, article module, example plugin choices and sample data here. Existing Default installations retain their historical data; follow the [upgrade migration rules](.agents/skills/nocobase-app-upgrade/references/edge-cases.md#migrations) when removing example registrations.

## Getting started

Configure the application, then start the development server:

```bash
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

`pnpm nocobase config init` writes `config.yml` from `config.example.yml`, keeping its comments and generating the first key of `secrets.keys`, which encrypts what the application stores as a secret and from which the sign-in and session keys are derived. It is only needed once; `pnpm dev` and `pnpm start` refuse to run until it has been. `pnpm nocobase config check` loads the configuration the way a start would, connects to any database other than SQLite, and reports what would stop the application from starting or quietly misbehave.

`pnpm dev` starts the API server and the Vite client together, picks free ports if the defaults are taken, and prints the URL to open. Use the printed URL rather than assuming a port.

### Develop against another backend

Set `PROXY_TARGET_URL` to the backend application's public URL, including its mount path but excluding `/api`:

```bash
# Example only: replace /main with the backend's actual public mount path.
PROXY_TARGET_URL=http://127.0.0.1:13000/main pnpm dev
```

**`/main` is the fallback, not a required or fixed path.** Local development reads `APP_BASE_PATH` from the command-line environment, then `.env.local`, then `.env`, falling back to `/main` when unset. The remote path comes from `PROXY_TARGET_URL`; it is not inferred from the local `APP_BASE_PATH`. Read the target application's actual public URL before constructing this value. If it is mounted at the origin root, use the origin URL without a mount path.

For example, these applications can use different paths:

```bash
APP_BASE_PATH=/local PROXY_TARGET_URL=http://127.0.0.1:13000/crm pnpm dev
# /local/api/users -> http://127.0.0.1:13000/crm/api/users
# /local/ws        -> ws://127.0.0.1:13000/crm/ws
```

This runs Vite with your local client source and proxies API and WebSocket requests to that application. It does not start a local backend, allocate its port, wait for its health endpoint, or watch server configuration/plugins. Existing `beforeDev` hooks still run to prepare client artifacts. Open the printed **Local** URL (the Vite port); **Backend** identifies the target.

The target can be another local project running `pnpm dev`, or an HTTP(S) deployment. Use its printed application URL, not its Vite URL. Local `APP_BASE_PATH` and the remote mount path may differ: local `/main/api/users` can map to remote `/crm/api/users`. Trailing slashes are accepted. Credentials, query strings, and fragments are not accepted in the target URL.

Requests use the remote backend's data and permissions, including writes. Only `<APP_BASE_PATH>/api` and `<APP_BASE_PATH>/ws` are proxied; application root callbacks and absolute URLs returned by the backend keep their original routing. Cookie domain/path scopes are adapted to the local application. HTTP and WebSocket requests whose Origin matches the local request's protocol and Host are forwarded with the target Origin, so browser authentication and realtime connections pass the backend's same-origin checks. Same-origin Referer URLs within the local app base are mapped to the target app base as well; requests without Origin keep it absent. Other origins and referers remain unchanged and subject to backend validation. HTTPS-only cookie requirements remain enforced, and authentication flows using explicit callback URLs still require appropriate callback configuration.

The variable can also be set in `.env` or `.env.local`; the command-line environment takes precedence. Restart `pnpm dev` after changing the target. Without this variable, development still starts both the local backend and Vite. Production builds ignore it.

Use `APP_SERVER_PORT` to choose the local application port in either development mode. With `PROXY_TARGET_URL` set, it selects Vite's preferred port (5173 when unset); without a proxy target, it selects the local backend's preferred port (13000 when unset), while Vite still starts from 5173. If the preferred port is occupied, development selects the next available port and prints the actual URL. The remote backend address is always taken from `PROXY_TARGET_URL`.

```bash
APP_SERVER_PORT=13399 PROXY_TARGET_URL=http://127.0.0.1:13000/main pnpm dev
# Local: http://127.0.0.1:13399/main/ when 13399 is available.
# Replace /main with the remote application's actual mount path.
```

### Review your configuration

`pnpm nocobase config init` wrote `config.yml` from `config.example.yml`, with a generated `secrets.keys` key filled in. It gets you running on SQLite; adjust it for your situation:

- **Database.** SQLite needs no server and works as it is. Another one means installing its driver first — `pnpm add @nocobase/db-postgres`, and `pnpm remove @nocobase/db-sqlite` if nothing else uses SQLite — then `pnpm nocobase config init --dialect postgres --force` to rewrite the connection, and `pnpm nocobase config set` for its settings, with `--from-env` for the password so it stays out of the shell history. Which dialects the application can run on is decided by what it depends on, not by this file: a driver it does not have cannot be introduced from here.
- **Change a value** with `pnpm nocobase config set key=value`, which keeps the comments and refuses a section the application does not know. Values that differ per machine — `APP_SERVER_PORT`, `APP_SERVER_HOST`, `APP_PUBLIC_ORIGIN` — are better set in the environment, which is applied over this file; `config set` says when an environment variable overrides what it wrote.
- **Where the application is served.** `APP_BASE_PATH` is the public mount path, `/main` by default, so the development URL looks like `http://127.0.0.1:13000/main/`. `APP_SERVER_PORT` and `APP_SERVER_HOST` change what the server binds to.
- **Anything a feature you enable requires** — mail delivery, IM webhooks, storage. Every section is already here, commented out where it is optional.

`config.yml` is gitignored because it holds your `secrets.keys`. Deploy it through your secret management rather than committing it.

Keep the key: what was encrypted under it cannot be read without it. To rotate it, put a new key first in `secrets.keys` with a higher version and keep the old one after it, run `pnpm nocobase secrets rotate` (`pnpm nocobase secrets status` shows what is left to reseal), then remove the old key. Changing the current key signs everyone out.

To run against a production build instead:

```bash
pnpm build
pnpm start
```

## Project structure

```text
client/                  Browser application
├── routes.ts            Your page routes
├── pages/               Your page components
├── components/          Your components
│   └── ui/              shadcn/ui primitives
├── layouts/             App layout
│   └── components/      Layout containers, navigation, branding and account controls
├── routing/             Route rendering, access checks, loading and error UI
├── locales/             Your translated strings
├── theme/               App-wide theme and light/dark selector
├── extensions/          Application-owned copies of plugin-published UI
├── plugins.ts           Which plugins the browser loads
├── react-providers.ts   Your React context providers
├── service-provider.ts  Your client startup logic
└── runtime.ts           Composition root tying the above together

server/                  API server
├── routes/              Your HTTP endpoints
├── providers/           Your services and their lifecycle
├── config/              Application configuration composition
├── plugins.ts           Which plugins the server loads
├── app.ts               Application assembly
├── runtime.ts           Composition root
├── standalone.ts        Node entry point
└── embedded.ts          Entry point when a host process mounts it

cli/                     Command line
├── plugins.ts           Which plugins contribute commands and build and dev hooks
└── commands/            Your own commands, under the app topic (created when needed)

database/
├── main/
│   ├── migrations/      Schema history for the main connection
│   └── seeds/           Initial example data
├── analytics/
│   ├── migrations/      Independent analytics schema
│   └── seeds/           Channel, campaign and daily metric examples
└── externalCrm/
    └── metadata/        <name>.json per Collection: the external CRM's hand-written metadata

tests/                   Unit and integration tests, run by Vitest
└── playwright/          Browser tests against a running application, run by Playwright
config.yml              Your configuration, written by pnpm nocobase config init; gitignored
config.example.yml       Documented configuration template
```

The three files named `runtime.ts`, `plugins.ts`, and `routes.ts` are composition roots: they list what the application is made of. Reading them tells you what is loaded and in what order.

## Scripts

`pnpm dev`, `pnpm build` and `pnpm start` are the application's scripts. Everything else is `pnpm nocobase <topic> <command>`, which pnpm resolves to the application's CLI without a script; `pnpm nocobase --help` lists them all.

### Everyday development

| Script             | What it does                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`         | Start the API server and client with hot reload                                                                                 |
| `pnpm build`       | Build the client and server into `dist/`                                                                                        |
| `pnpm start`       | Run the built server; requires `pnpm build` first                                                                               |
| `pnpm build --tar` | Build, then pack `dist/`, `config.example.yml` and the `Dockerfile` with its `.dockerignore` into `storage/exports/dist.tar.gz` |

### Database

| Command                              | What it does                                                                                                                                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm nocobase db apply`             | Apply pending migrations from your `database/main/migrations/` and from every registered plugin, then pending seeds from `database/main/seeds/` and from those plugins                              |
| `pnpm nocobase db reset`             | Destructive: drop every managed schema object, then rerun all migrations and seeds from empty; asks first, and needs `--force` in CI                                                                |
| `pnpm nocobase db repair`            | Realign recorded migration and seed checksums with the current sources; `--dry-run` reports without writing                                                                                         |
| `pnpm nocobase collections generate` | Write `collection.json`, `metadata.json` and `schema.json` for every Collection under `database/<connection>/collections/`, plus a `_manifest.json`; `--check` fails when the files are out of date |

Migrations and seeds also run automatically on startup while `database.connections.main.migrations.autoRun` is `true` in `config.yml`. Run `pnpm nocobase db apply` explicitly when you want to apply a change without restarting. Both halves run only what is pending, so running it on an already-migrated database applies seeds alone.

Database tasks support `--connection <name>` and `--all`; no argument targets `database.default`. Per-connection source and upgrade rules are documented in [migrations and seeds](.agents/skills/nocobase-app-development/references/migrations.md).

### Analytics database example

The application supplies an independent managed `analytics` SQLite connection,
stored at `storage/analytics.sqlite` when running standalone. Its defaults are
loaded before `config.yml`, so existing and generated main-only configurations
work, and explicit file settings can override the connection. `main` remains the
system database. This demonstration belongs only to Examples.

Migrations and seeds run automatically on startup. To initialize only analytics
from this application directory:

```bash
pnpm nocobase db apply --connection analytics
```

| Collection     | Initial records | Purpose                                                        |
| -------------- | --------------- | -------------------------------------------------------------- |
| `channels`     | 3               | Search, social and email channels; unique channel code         |
| `campaigns`    | 4               | Channel-linked campaigns in draft, active and completed states |
| `dailyMetrics` | 12              | One row per campaign and date for September 6–8, 2026          |

Channels have many campaigns; campaigns have many daily metrics. Each campaign
and date pair is unique. Deleting a campaign cascades to its metrics; deleting a
channel with campaigns is rejected. Budgets, spend and revenue are integer cents.
The draft campaign has zero metrics to demonstrate the distinction between zero
and absent data. Seeds use stable IDs and a transaction; normal reruns preserve
edits and deletions, and explicit replays insert only missing identities.

`server/routes/analytics.ts` exposes the following through
`defineRepositoryApiRoutes`, each explicitly bound to `analytics`:

| Repository API name     | Collection     |
| ----------------------- | -------------- |
| `analyticsChannels`     | `channels`     |
| `analyticsCampaigns`    | `campaigns`    |
| `analyticsDailyMetrics` | `dailyMetrics` |

Each supports `findMany` (maximum 100), `findOne`, `count`, `exists`, `aggregate`,
`groupBy`, `createOne`, `updateOne`, and `deleteOne`. Like the Repository example
plugin, all signed-in users can manage the sample records. Server write policies
allow only declared fields; use `channel.connect` and `campaign.connect` for
relations. IDs are accepted on creation but cannot be changed through updates.

Requests use `POST <app-base>/api/<repository>/<action>`, for example
`POST /main/api/analyticsDailyMetrics/groupBy` with this JSON body:

```json
{
  "by": ["campaignId"],
  "aggregate": {
    "kind": "aggregate",
    "version": 1,
    "items": [
      { "kind": "count", "alias": "days" },
      { "kind": "sum", "field": "spendCents", "alias": "spendCents" },
      { "kind": "sum", "field": "revenueCents", "alias": "revenueCents" }
    ]
  }
}
```

The response is wrapped in `{ "data": ... }`. Use the application's authenticated
API client, for example `api.repository('analyticsChannels').findMany({ limit: 10 })`.

### Choosing people example

Open **Choosing people** from the homepage or navigation (`/user-scopes`). The page in `client/pages/user-scopes/index.tsx` renders the Users plugin's `UserScopePicker` the way an approval step would: conditions are combined in order and Preview shows whom they name, each person once. Specific users and users with a role come with the Users plugin; this application adds two more ways of choosing people, the way a departments plugin would. `server/providers/user-scope-examples.ts` registers them on `userScopeServiceToken` and `client/lib/user-scope-types.ts` on `userScopeTypesToken` (editors in `client/components/user-scope-editors.tsx`):

- **Department members (example)** (`examples.department`): one department, or several with Multiple departments, including the departments below it, each leader before its members.
- **Leaders above the person (example)** (`examples.leaders`, `{ levels: 1–3 }`): the leaders of the person's own department and those above it, nearest first. It resolves for the person the scope is for (`subjectId`), such as whoever starts an approval; **Preview as** chooses that person, and the signed-in user is the default.

The sample organization lives in code, in `shared/user-scopes.ts`: Company (Grace Chen) → Sales (Henry Wu) → East sales team (Iris Park; Jack Lee, Kate Moore), and Company → Support (Liam Zhao; Mia Rossi). Its people are sample accounts created with sample data (`APP_SAMPLE_DATA=true`, or `pnpm nocobase db sample` later), emails ending in `@user-scopes.example.com`. Previewing leaders above Jack Lee lists Iris Park at one level, then Henry Wu at two and Grace Chen at three.

### External database example

Not every database an application reads is one it owns. The `externalCrm`
connection in `server/config/database.ts` shows the shape of one that is not:
`schemaManagement: 'external'` tells NocoBase to read the schema and never
change it, and `naming` strips the CRM's `crm_` table prefix when mapping
tables to logical Collection names. No migrations or seeds run against it, and
the Builder refuses DDL on it.

What the schema cannot say — titles, descriptions, and which column is a relation — comes from `database/externalCrm/metadata/<name>.json`, one metadata document per Collection, written by hand and committed. That is the default metadata source for an external connection, so nothing has to be configured; `metadataStore` can point at another directory in the same layout when metadata is kept elsewhere. Nothing generates or rewrites these files. Run `pnpm nocobase collections generate --connection externalCrm` afterwards to refresh the gitignored cache under `database/externalCrm/collections/`; a document whose table has gone is reported as unused metadata rather than deleted.

The connection points at `storage/external-crm.sqlite` so the example runs
without a real CRM. `server/providers/external-crm.ts` plays the part of the
foreign system: when the connection is the SQLite stand-in and the tables are
missing, it creates `crm_customers` and `crm_orders` with the raw client and
inserts three customers and four orders. Point the connection at an actual
database in `config.yml` and the provider does nothing.

Open **External CRM** from the homepage or navigation (`/external-crm`). The
page in `client/pages/external-crm.tsx` lists the CRM's orders with their
customers, filtered by status, entirely through the read-only routes below; it
addresses everything by logical name and never sees the `crm_` table prefix.

`server/routes/external-crm.ts` exposes the two Collections read-only through
`defineRepositoryApiRoutes`, bound to `externalCrm`:

| Repository API name | Collection  |
| ------------------- | ----------- |
| `crmCustomers`      | `customers` |
| `crmOrders`         | `orders`    |

Each supports `findMany` (maximum 100), `findOne`, `count`, `exists`,
`aggregate` and `groupBy` for signed-in users; write actions are not exposed.
Logical names work as they do for managed tables — filter on `status`, sort by
`id`, select `orderNo` and include the `customer` relation — because the
Repository resolves them through the connection's naming and metadata. For
example, `POST /main/api/crmOrders/findMany` with:

```json
{
  "filter": { "status": "paid" },
  "sort": {
    "kind": "sort",
    "version": 1,
    "items": [{ "kind": "field", "path": ["id"], "direction": "asc" }]
  },
  "select": {
    "kind": "select",
    "version": 1,
    "root": {
      "kind": "selection",
      "fields": ["id", "orderNo", "totalAmount"],
      "includes": [
        {
          "kind": "include",
          "relation": "customer",
          "select": { "kind": "selection", "fields": ["id", "displayName"] }
        }
      ]
    }
  }
}
```

`pnpm nocobase collections generate --connection externalCrm` writes `collection.json`, `metadata.json` and `schema.json` per Collection under `database/externalCrm/collections/`, as it does for a managed connection; the manifest records `schemaManagement: external` and no migration head, since the CRM has no migration history this application knows about. That directory is a gitignored cache; only `database/externalCrm/metadata/` is committed.

### Checks

| Script               | What it does                                                 |
| -------------------- | ------------------------------------------------------------ |
| `pnpm test`          | Run the test suite once                                      |
| `pnpm test:watch`    | Re-run tests as files change                                 |
| `pnpm test:coverage` | Run tests and write a coverage report                        |
| `pnpm typecheck`     | Typecheck the client, tooling, and server                    |
| `pnpm lint`          | Report lint problems                                         |
| `pnpm fix`           | Fix lint problems, then format                               |
| `pnpm check`         | Everything above plus a build; what to run before committing |

`pnpm nocobase locales check` reports a language declared in `client/locales/` but not `server/locales/`, or the reverse, and exits nonzero until the lists align. The browser builds its language picker from the client list, so a client-only language still works in the interface; server messages fall back to English and the language control explains that fallback. Add the matching server locale when server-produced text should use the same language.

### Plugins

Plugins add features to your application. Let these commands edit `package.json`, `client/plugins.ts`, and `server/plugins.ts` for you rather than editing those files by hand.

Preinstalled plugins belong in devDependencies and provide Skills. Run `pnpm nocobase plugin register <name>` to enable one. Run `plugin unregister <name>` to retain it for development or `plugin remove <name>` to uninstall it together with its synchronized Skills.

| Command                                | What it does                                                |
| -------------------------------------- | ----------------------------------------------------------- |
| `pnpm nocobase plugin register <name>` | Install a plugin and wire it into the client and server     |
| `pnpm nocobase plugin remove <name>`   | Remove a plugin and its wiring                              |
| `pnpm nocobase plugin update [name]`   | Upgrade one or all registered plugins and re-sync skills    |
| `pnpm nocobase plugin inspect <name>`  | Report a plugin's registration state; read-only             |
| `pnpm nocobase package remove <name>`  | Remove a direct NocoBase package and its synchronized Skill |
| `pnpm nocobase skills sync`            | Sync direct NocoBase package Skills into `.agents/skills/`  |

`pnpm install` automatically runs `pnpm nocobase skills sync` through the application's `postinstall` hook. Run `pnpm nocobase skills sync` manually when install scripts were disabled or Skills need refreshing.

Use a full package name, as with `plugin register` and `plugin remove`; short names such as `authentication` also work. The optional name is a positional argument, not `--plugin`.

```bash
pnpm nocobase plugin update @nocobase/app-plugin-authentication  # Update one registered plugin
pnpm nocobase plugin update authentication                      # Equivalent short name
pnpm nocobase plugin update                                     # Update all registered plugins
pnpm nocobase plugin update @nocobase/app-plugin-authentication --dry-run  # Preview only
```

With no arguments, the command updates every plugin registered in `client/plugins.ts`, `server/plugins.ts` or `cli/plugins.ts`. To update a preinstalled plugin in `devDependencies`, pass its name explicitly. The command uses the application's package manager. With pnpm, it follows the declared version ranges. After a successful update, the application synchronizes its agent Skills.

Ordering in `client/plugins.ts` and `server/plugins.ts` is contribution order, and a plugin is enabled by appearing in the array. Reorder entries or pass a plugin its options by hand; leave adding and removing entries to the commands.

### Removing a NocoBase package

Before removing a direct `@nocobase/*` dependency, search the application's imports, plugin registrations, routes, services, configuration keys, tests, and build scripts for references to it. Migrate or remove those references first. The removal command updates package metadata and synchronized Skills; it does not rewrite application source or configuration and cannot decide whether the capability is still required.

```bash
pnpm nocobase package remove @nocobase/example
pnpm nocobase package remove @nocobase/example --dry-run
pnpm nocobase package remove @nocobase/example --json
```

For an ordinary package, the command uses the application's package manager to remove the dependency and update both `package.json` and the lockfile, then removes only the Skill directories recorded as owned by that package. For an `@nocobase/app-plugin-*` package, it reuses the `plugin remove` steps so Client, Server, and CLI registrations are removed together with the dependency and its Skills. Use `pnpm nocobase plugin unregister <name>` to keep the package and its Skills available for development.

After an interrupted or manual removal, make sure the manifest no longer declares the package and run a full `pnpm nocobase skills sync` to reconcile stale package-owned output. Passing a package already absent from the manifest to `package remove` can clean its recorded historical Skill ownership without uninstalling any other package.

### Diagnostics

| Command                       | What it does                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| `pnpm nocobase dist retarget` | Replace native binaries with the target platform's; part of `pnpm build`                    |
| `pnpm nocobase dist check`    | Check that everything your server and CLI import reaches a deployment; part of `pnpm build` |

#### Deploying to a different machine

`pnpm build` produces `dist/`, which is the whole deployment: copy it to a server and run it. The build already ran `pnpm install --prod` inside `dist/`, so the tree ships with its `node_modules` and needs no install step on the server. It also keeps its own `package.json`, so `pnpm install --prod` run inside `dist/` on the server reinstalls exactly the same set: useful when `node_modules` was left out of a copy, never required after a normal build.

Client packages are not among them. Plugins declare what their browser code needs as peer dependencies, so your application installs one shared copy for its Vite build, while `dist/` opts out of peer installation entirely — `lucide-react`, `@base-ui/react` and the rest never reach a server that has no browser in it.

**The build targets the machine you run it on**, so `pnpm build && pnpm start` works. Deploying elsewhere means saying where:

```bash
pnpm build --help                                 # all build options
pnpm build                                        # this machine
pnpm build --target linux-x64                     # most Linux servers
pnpm build --target linux-arm64                   # ARM servers, Graviton
pnpm build --target linux-x64-musl                # Alpine, and most slim container images
pnpm build --target linux-x64 --node-version 24   # explicitly target Node 24
```

A `.node` binary is compiled for one platform, architecture, C library, and Node version at once, so a build made on a Mac installs binaries a Linux server cannot load. `--target` sets platform, architecture, and C library together, because they are chosen together: `linux-x64` and `linux-x64-musl` are different binaries, and Alpine needs the musl one. If you are unsure, `ldd --version` on the server prints `musl` for musl and `GNU libc` otherwise.

`--node-version` takes the major version your server runs, separately, because the same Linux host may run any of several. The binary retargeter knows ABI mappings for 20, 22, 24, and 26; the application itself requires Node >=24.

`pnpm build --help` (or `-h`) lists build options and exits without loading build dependencies, running hooks, or modifying `dist/`. Every successful build records `nocobase.buildTarget` in `dist/package.json`, including builds with no native modules: `platform`, `arch`, `libc`, `nodeMajor`, and `nodeAbi`. Use `libc` only for Linux; its value on other platforms is a compatibility placeholder. Deployment checks should compare these fields with the host runtime and also respect `engines.node`. With `--target current` (the default), the Node version and ABI come from the running process; an explicit platform target defaults to Node 24 unless `--node-version` is supplied.

For example, `pnpm build --target linux-x64 --node-version 24` produces:

```json
{
  "nocobase": {
    "buildTarget": {
      "platform": "linux",
      "arch": "x64",
      "libc": "glibc",
      "nodeMajor": 24,
      "nodeAbi": 137
    }
  }
}
```

`nodeMajor` describes the target runtime, not the Node version used to run the build. No target patch version is implied. These fields provide platform and Node ABI checks for deployment; they do not describe system libraries, CPU instruction requirements, or other runtime prerequisites.

If your application has no native modules — `pg`, `mysql2`, and `tedious` are all plain JavaScript — no platform-specific binaries need retargeting. The build still records the selected target, and the deployment runtime must satisfy `engines.node`.

#### Serving static assets from a CDN

Set `CDN_BASE_URL` when building to use a CDN for Vite-generated asset URLs:

```bash
CDN_BASE_URL=https://cdn.example.com/my-app/v1/ pnpm build
```

Use a full HTTPS URL ending in `/`. The build reads the process environment first, then `.env.local`, then `.env`. Unset, empty or whitespace-only values keep the default relative base (`./`). Development ignores this variable. This is a build parameter, not a `config.yml` option or a runtime variable listed by `pnpm nocobase config variables` or `dist/variables.json`; changing it requires rebuilding.

Upload the static files in `dist/client/` to the configured CDN prefix, preserving their paths. For example, `dist/client/assets/index-abc.js` must be available at `https://cdn.example.com/my-app/v1/assets/index-abc.js`. Configure the CDN to allow cross-origin module and font requests from the application origin. A release-specific prefix keeps different builds separate; retain assets needed by clients still running an older release.

Keep the complete `dist/client/` tree on the application server, and serve the application's HTML through it so runtime configuration is injected. The CDN setting changes Vite-processed HTML, JavaScript and CSS resource URLs, and static files addressed with `resolveAssetUrl`, including this template's logos:

```tsx
import { resolveAssetUrl } from '@nocobase/app-client';

<img src={resolveAssetUrl('/assets/logo-mark.png')} alt='Logo' />;
```

Pass the file's path relative to `dist/client/`, with or without a leading slash. `resolveAssetUrl` reads `import.meta.env.BASE_URL`, which Vite replaces with the configured `base` during the application build; the browser does not read `CDN_BASE_URL` from the server environment. With an absolute HTTP(S) CDN base it returns the CDN URL, otherwise it falls back to `resolveAppUrl` and the runtime `APP_BASE_PATH`. Already resolved URLs are preserved. Use `resolveAppUrl` for API URLs, page links and runtime-generated resources; the CDN must actually contain a file before it can be served there.

#### Packing the build

`pnpm build --tar` writes `storage/exports/dist.tar.gz`, the artifact `@nocobase/app-installer` installs on a server.

The archive has two levels: `config.example.yml`, `dist/` and, when the application has them, the `Dockerfile` and `Dockerfile.dockerignore` sit at the root, and the build is inside `dist/`. A server builds the image from the extracted archive alone with `docker build --build-arg DIST=prebuilt .`. What `dist/` holds varies with the application; this is the shape:

```text
dist.tar.gz
├── Dockerfile
├── Dockerfile.dockerignore
├── config.example.yml
└── dist/
    ├── cli/
    ├── client/
    ├── node_modules/
    ├── server/
    ├── package.json
    └── pnpm-workspace.yaml
```

Combine it with `--target` when the archive is for another machine:

```bash
pnpm build --target linux-x64 --tar
```

#### Building a Docker image

For a source build using a CDN, pass its URL as a build argument:

```bash
docker build --build-arg CDN_BASE_URL=https://cdn.example.com/my-app/v1/ -t my-app .
```

With `DIST=prebuilt`, set `CDN_BASE_URL` on the earlier `pnpm build` command instead: the image packages the existing client files unchanged. Setting `CDN_BASE_URL` on a prebuilt image build or with `docker run -e` cannot change their compiled URLs. The source build does not read the host's `.env`; use the build argument.

`Dockerfile` builds this application from its sources into a production image. From the project root:

```bash
docker build -t my-app .
```

The build runs `pnpm build` inside the container, and the image holds only `dist/` and `config.example.yml`. `Dockerfile.dockerignore` keeps `config.yml`, `.env`, `storage/`, and `node_modules` out of the build context; keep the two files together. Settings in `.env` do not reach the image, so pass them to the container as environment variables.

The client is not tied to a mount path, so choose it when starting the container, `-e APP_BASE_PATH=/crm`; the image defaults to `/main`. The build runs on the builder's own architecture and cross-targets native modules, so `docker buildx build --platform linux/amd64,linux/arm64` compiles nothing under emulation.

To package a `dist/` you have already built instead, build it for the image's platform and pass `DIST=prebuilt`. Nothing is installed or compiled in the image, and it works in any directory that holds the build:

```bash
pnpm build --target linux-x64
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app .
```

`--target` and `--platform` must name the same architecture: Docker otherwise builds for the machine it runs on, which on Apple silicon is `linux/arm64`. The image build fails unless `dist/` was built for `linux` with glibc, the image's architecture, and Node 24, and unless it records `nocobase.relocatable`, which an `@nocobase/app-cli` from before relocatable builds does not. `dist/.env`, which `pnpm build` fills from your local `.env` files, is never copied in. One `dist/` covers one architecture, so a multi-platform image has to be built from source.

Run it with the configuration and data mounted, never copied in:

```bash
docker run -d --init -p 13000:13000 \
  -v ./config.yml:/app/config.yml:ro \
  -v ./storage:/app/storage \
  my-app
```

The image runs as the `node` user without pnpm, so `storage/` must be writable by UID 1000, and application commands run through `node dist/cli/index.js`, as in `docker run --rm -v ./config.yml:/app/config.yml:ro my-app node dist/cli/index.js config check`.

#### Adding a dependency

Where a package goes depends on which half of your application imports it.

| Imported from                     | Declare it in     |
| --------------------------------- | ----------------- |
| `server/`, `database/`, or `cli/` | `dependencies`    |
| `client/`, build tooling, tests   | `devDependencies` |

`dist/package.json` is generated from `dependencies` and is what a server installs, so a package in `devDependencies` is missing there however well it works locally. Client packages need nothing at runtime — Vite resolves and inlines them into `dist/client` while building.

Plugins' browser packages need nothing from you: a plugin declares those as peer dependencies, so installing the plugin brings one shared copy into your application, and `dist/` never installs them.

`pnpm build` verifies the server half and fails the build if something is missing, naming the package. One case it cannot check is an import whose name is assembled while the program runs:

```ts
await import(`${name}/index.js`);
```

Nothing can tell in advance which package that names, so declare it in `dependencies` when you write the code.

#### When the build or the deployment goes wrong

**`Cannot find module` on the server, but it runs locally.** The package is in `devDependencies`, which `dist/package.json` is not generated from. Move it to `dependencies` and rebuild.

**A browser package fails to resolve while building your application.** A plugin declares it as a peer dependency and something has to provide it. Add it to your `devDependencies`.

**`Error loading shared library`, `invalid ELF header`, or a bare reference to a `.node` file at startup.** The binary does not match the server. Compare what the build targeted against the server:

```bash
node -e "console.log(require('./dist/package.json').nocobase.buildTarget)"
node -p "process.platform + '-' + process.arch"   # on the server
node -p "process.versions.modules"                # on the server: the ABI
```

Rebuild with a matching `--target` and `--node-version`. ABI 115 is Node 20, 127 is Node 22, 137 is Node 24, 147 is Node 26.

**`no prebuilt binary for <target>` during the build.** The package publishes no build for that combination. Check whether the version you depend on supports the target, and whether a musl build exists if you asked for one — musl coverage is thinner than glibc.

## Configuration

`server/config/` and `client/config/` contain editable TypeScript defaults. `config.yml` holds environment-specific overrides, written by `pnpm nocobase config init` and yours to edit from there. It is gitignored because it carries your `secrets.keys`; deploy it through your secret management rather than committing it. It is generated from `config.example.yml`, which is kept beside it as the reference for every option.

Two settings decide where the application is reachable:

- `APP_BASE_PATH` is the public path the application is mounted at, `/main` by default. The browser API base URL is derived from it as `<APP_BASE_PATH>/api`.
- `APP_PUBLIC_ORIGIN` is the external origin used to build callback and redirect URLs. Set it in production. It must not repeat the base path — the runtime joins the two.

An environment variable a section declares takes precedence over the file, and the file over the code defaults. `pnpm nocobase config env` lists the variables and whether each is set; `pnpm nocobase config variables` describes each one — what it sets, whether it is a secret, whether a deployment must supply it — and `pnpm build` writes that description to `dist/variables.json`. `DB_*` set the main database connection, `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` the first administrator, and `APP_SAMPLE_DATA=true` loads sample data that has yet to run, including samples previously skipped. `${NAME}` in `config.yml` is not expanded.

## Testing

For a visual check, run `pnpm exec playwright install chromium` once, then `pnpm nocobase screenshot / --widths 1440,390 --locales en-US,zh-CN`. The command starts and discards an isolated development instance and writes images under `output/screenshots/`. See [development screenshots](.agents/skills/nocobase-app-development/references/screenshots.md) for warm reuse and interaction hooks.

Tests live in `tests/`, never beside the source they cover. Group tests by the source they cover: `tests/client/` for pages, components and client logic; `tests/server/` for services and routes; `tests/database/` for migrations and seeds; `tests/cli/` for application commands; and `tests/project/` for package configuration and build artifacts. Create optional directories with their first test. Vitest projects select jsdom for client tests and Node for the other groups, so no per-file environment override is needed. Both projects run files sequentially because client integration tests also provision databases; client setup files apply only to the client project. Keep shared helpers and data in `tests/helpers/` and `tests/fixtures/`, without test files. Browser tests belong in `tests/playwright/`, which Vitest skips. Playwright does not start the application: start it first (`pnpm dev`, or `pnpm build` and then the built application), then run `pnpm test:e2e`; each test reads the application URL, including its base path, from `APP_URL`. Tests that only need a real server, real authentication, or a real database run under Vitest with `createAppTest()` from `@nocobase/app-testing/server`.

Application tests use the `/server`, `/client` and `/cli` entries of `@nocobase/app-testing`. Start page tests from `tests/client/page-harness.test.tsx`: it uses `renderWithApp()` with real application hooks, strict translations, permission checks and a test toaster. Prefer an actual test server for application requests. Use `answerApi()` for cases that require controlled protocol responses, and replace an external service through `services` only when the real boundary cannot be exercised, without also registering its owning plugin. The template's Vitest configuration includes client plugins in custom package scopes so their contexts and service tokens remain shared. See `.agents/skills/nocobase-app-development/references/testing.md` for fixture ownership and complete server, migration and CLI examples.

For authentication, permissions and persisted page behavior, use `tests/helpers/authenticated-client.tsx`. It starts the real application on isolated databases, signs in through its API, and forwards requests with a cookie jar to the in-process server. `tests/setup/application-environment.ts` keeps the DOM in jsdom and loads server dependencies through Vite's server environment so Node workers are not rewritten as browser workers. Prefer real components, hooks and services; inject a transport failure or delay only when the scenario requires it. Verify the final UI and server state after retries and permission reloads, not just that a request was called.

### Notification verification

Exercise the application's business notification flow, or use a server-side command resolving `notificationServiceToken` and calling `send()` with complete messages and explicit recipients. Inspect the returned notification ID through the protected `/api/notifications/logs` API or the logs page installed by the application. Log access requires `page:notification.logs` `access`.

Examples enables the database-backed `in-app` channel named `inbox` by default. Send to an explicit application user ID and read the delivered message at `/inbox`. A `notification.channels` setting in `config.yml` replaces the defaults; include `inbox` when configuring other channels.

## API documentation

The application documents every `/api` endpoint it serves — its own routes, every registered plugin's, the data endpoints and Better Auth's sign-in endpoints — in an OpenAPI 3.1 document:

- Swagger UI: `<origin><APP_BASE_PATH>/api/swagger/docs`, such as `http://127.0.0.1:13000/main/api/swagger/docs`
- JSON: `<origin><APP_BASE_PATH>/api/swagger`

Only a signed-in user or an API key may read them; anyone else gets `401`. Open the Swagger UI in a browser where you are signed in, or, from a script, send an API key created with `POST <APP_BASE_PATH>/api/apiKeys` in the `x-api-key` header. Swagger UI's **Authorize** button takes a key too and keeps it across reloads.

```bash
curl -H "x-api-key: <key>" http://127.0.0.1:13000/main/api/swagger
```

Replace `/main` with the application's `APP_BASE_PATH`. An application without the authentication plugin registers no way to tell who is asking, so it does not serve the documentation at all and both URLs answer `404`. There is no setting that makes it public.

## Working with an AI agent

`AGENTS.md` describes how to build features here, and `.agents/skills/` contains package-owned guidance generated by `pnpm nocobase skills sync`. Give an agent an API key when it needs to call the application: it learns the available endpoints from the API document above rather than from route sources. If you use Claude Code, `CLAUDE.md` points at the same guidance. Keep application-specific rules in committed `AGENTS.md` files because synchronization replaces package-owned Skill directories.

## License

MIT

## 数字类型示例

首页的“数字类型”卡片和侧栏入口打开 `/numeric-examples`。页面调用当前默认数据库的
`GET /api/numericExamples`，可切换 Query / Repository 和全部样本、空值样本、空结果。
接口仅供已登录用户读取共享示例数据，不开放写入或任意 SQL。

`database/main/migrations/202609100002_create_numeric_examples.ts` 创建
`numericExamples`，声明 `increments` ID、唯一的样本名称以及 INTEGER、BIGINT、
DECIMAL(30,6)、FLOAT、DOUBLE 字段。
`database/main/seeds/202609100002_seed_numeric_examples.ts` 使用 Query insertInto
插入七组固定样本：小整数、负数、零、相邻的大整数、小数和空值。
BIGINT 使用字符串 `9007199254740992` / `9007199254740993`，不会先转成 JavaScript number。
重复执行种子不会覆盖已编辑的同名样本；初始化数据是 Examples 模板的教学内容。

应用启动时按现有配置执行迁移与种子。关闭自动执行时，在模板目录运行：

```sh
pnpm nocobase db apply
```

页面使用带引号的 JSON 值和实际 JavaScript 类型标签展示普通读取，并支持按 increments、INTEGER、BIGINT、DECIMAL、FLOAT 或 DOUBLE 升序 / 降序排序，以及查看各字段的 COUNT、SUM、AVG、MIN、MAX。DECIMAL 保留数据库格式；SQLite 的底层存储精度限制、
浮点舍入和 increments 的数据库差异均保持可见，不在页面中做 Number() 转换或补零。
空值样本的 ID 非空，所以 COUNT(id) 为 1；其他数字字段 COUNT 为 0。

后端实现位于 `server/providers/numeric-examples-service.ts` 和
`server/routes/numeric-examples.ts`，页面位于 `client/pages/numeric-examples.tsx`。
这是 Examples 独有内容，不改变 Default 模板或数据库运行时。

## Numeric types example

Open **Numeric types** from the homepage or navigation (`/numeric-examples`).
The page reads the current default database through the authenticated, read-only
`GET /api/numericExamples` endpoint. Switch between Query and Repository, or
select all samples, the null sample, and empty input. Tables show actual JSON
values and JavaScript types, plus COUNT(field), SUM, AVG, MIN and MAX.

The application owns `numericExamples`: an `increments` ID, a unique sample key,
and INTEGER, BIGINT, DECIMAL(30,6), FLOAT and DOUBLE fields. The migration is
`database/main/migrations/202609100002_create_numeric_examples.ts`; initial data
lives in `database/main/seeds/202609100002_seed_numeric_examples.ts`. Run
`pnpm nocobase db apply` when automatic startup tasks are disabled. Seeds insert missing
sample keys and preserve existing records on repeat runs.

Seven fixed samples include 42, negatives, zero, the adjacent BIGINT values
9007199254740992 and 9007199254740993, fractions and nulls. Exact inputs use
strings; the page never converts BIGINT or DECIMAL to Number. Decimal formatting
and native floating arithmetic may differ by database. SQLite still has numeric
storage precision limits, and increments uses each database's physical ID type.
Every signed-in user may read these sample records; the endpoint exposes no
writes or arbitrary collection/query parameters. Row previews are capped at 100;
aggregates cover the entire selected sample set.

This is Examples-only teaching content, so it does not change Default.

## Runtime paths and application creation

`runtime.paths`, configuration context `paths`, and `app.paths` share one resolved `AppPaths` object. Use `paths.storage('...')`, `paths.database('...')`, or the corresponding directory fields. `AppPathOptions` is input only; application path policies run before the final object is created and configuration is loaded. Standalone entries declare the deployment root in `server/runtime.ts` so the server and CLI share persistent storage outside the compiled code directory. That storage is `storage/` under the deployment root unless `APP_STORAGE_DIR` names another directory, absolute or relative to the deployment root; set it when the deployment root itself is replaced on every release, as an installer that keeps one directory per release does.

`server/app.ts` calls `createAppFromRuntime(runtime)` to transfer configuration, paths, mode and Host logging policy and bind `runtime.app`. Keep Provider, middleware and route registration explicit and ordered; `startApplicationInScope` owns startup and shutdown binding.

## Strict startup verification

Set `NOCOBASE_STRICT_STARTUP=true` when running `pnpm dev` or `pnpm start` in automated verification. Startup failures, including job import failures, exit nonzero after resource cleanup. Strict dev runs the server without watch mode so a failed server cannot remain hidden behind a watcher; restart the command after server or configuration changes. Client HMR remains available. Omit the variable or set it to `false` for normal development with server hot reload. Request errors and individual job execution failures do not terminate the application.

## Offline Mail example

The Examples application registers Mail and Mail Example (demo providers and seed data only) on both the client and server. The pages come from the Mail plugin: connect an offline demo mailbox in **Personal settings › Messages › Mail accounts** (`/me/mail`), then open **Mail** (`/mail`) to synchronize sample messages, send, and simulate delivery. **System settings › Messages › Mail** (`/settings/mail`) shows the providers and run logs. The `demo`, `demo-microsoft`, and `demo-imap-smtp` providers are configured in `server/config/mail.ts` and require no external credentials.

Mail Example is loaded only by this template. Default already registers the Mail plugin and its configuration factory, so an application created from Default only needs to configure real providers (Gmail, Microsoft 365, or IMAP/SMTP) in `server/config/mail.ts` or `config.yml`; see the plugin's Skill.

## Workflow management

Open **System management → Workflow management** in the sidebar to browse all fourteen lifecycle and office workflow definitions. The **Workflow definitions** tab filters by database-backed business category and opens each definition as a child page. Its vertical category navigation sits to the left of the list, with name filtering and refresh actions above the list; the add button creates a category with a name and a standard palette color, each category menu edits or deletes it, and dragging labels reorders categories (with keyboard-accessible move actions in the menu); deleting one uncategorizes its workflows without touching execution data. The workflow list shows the workflow name and execution count; definition links use only the workflow path without list filter parameters. Workflow details show the current category between the workflow title and execution count; users with workflow-management update permission can change it or choose Uncategorized. Each definition shows its parameter configuration form beside the diagram, with current values and one save action; configured diagram entries scroll to the corresponding parameter group. Definitions without configurable parameters show an empty state. Existing parameter dialog URLs remain available. Parameters are saved by workflow key, including timing settings, department selections and calendars. Dialogs preserve drafts on conflicts and confirm before discarding unsaved changes. The central parameter/configuration pages have been removed. Workflow-management update permission is required to edit; historical instance snapshots remain unchanged.

Lifecycle workflow parameters have one current record per workflow and one shared revision. Lifecycle examples store all parameter fields in the `values` JSON column of `lifecycleExampleWorkflowParameters`; office flows use `officeFlowsWorkflowParameters`. The parameter form shows one version and one save button. Successful inline saves update the current values and revision while keeping the detail page open. Lifecycle saves send `{ kind: 'lifecycle', values, expectedRevision, requestId }` to `PUT /api/workflows/definitions/:workflowId/parameters`; `values` may contain only the edited node fields. The server merges omitted fields, validates the complete configuration and updates the row atomically. Failed validation or a stale revision changes nothing. Apply the consolidation migration before running this version; historical execution snapshots are preserved.

Office distribution workflows share department role membership under `office.organization` and keep their dispatch rules under each workflow key. The parameter pane shows allowed departments, a same-department restriction, the default assignee role and default copy choices; the shared department editor is collapsed and uses searchable member selection. Team tasks default to their own department. Shared membership and workflow rules save atomically with separate revision checks, and referenced departments cannot be removed or renamed until the referencing workflow is updated. Existing assignment rows keep their participant snapshots. See the office example's README for legacy configuration precedence.

The **Execution records** tab lists lifecycle-managed business records across all workflows, with workflow filtering and pagination. Open a record to see its current node, previously visited nodes and the exact traversed edges in different colors. The transition history supports step-by-step replay, including loops and repeated visits, while **Latest progress** restores the full recorded path. History, effect runs and recorded execution parameters are shown beside the diagram on wide screens and stacked on narrow screens. The detail URLs can be opened directly and retain the parent list's filters when closed.

Workflow management requires `read` on the `workflow-management` settings item; category changes require `update`. Root has access. The application seed grants both actions to an existing `system-administrator` permission set without assigning users or overwriting an existing workflow grant. Apply the new plugin migration and application seeds through the normal database upgrade workflow before using the catalog. Initial categories are example business data, not lifecycle engine metadata. Existing business example pages remain accessible under their own policies.

## Internal workspace packages

The application can also be the root of a pnpm workspace, with internal packages under `packages/*` and the existing `client/`, `server/` and `database/` directories unchanged. New projects receive this workspace pattern automatically. Internal packages use `workspace:*` dependencies and may remain private. Run installation, development and deployment builds from the application root; `pnpm check` includes the internal packages' own checks. See [internal packages](.agents/rules/workspace.md) for configuration and development conventions.

## Procurement business example

The [procurement guide](docs/procurement.md) covers scoped references, atomic parent/line saves, exact amounts, native roles, a designated reviewer and test-data reset. The [business scenario index](docs/business-examples/index.json) identifies runnable resources and integration dependencies. Existing before-change experiment records remain separate from example verification and later Default adaptation results.

### Registration feedback

Password registration signs in new accounts by default (`auth.emailAndPassword.autoSignIn: true` in `server/config/auth.ts` and `config.example.yml`). An existing email returns an explicit error, exposing whether that email is registered. For enumeration protection, explicitly set `autoSignIn: false` and configure email verification with a sender or `onExistingUserSignUp` to notify the email owner. Existing explicit overrides remain effective; no configuration migration is performed. The authentication plugin warns at startup about registration with auto sign-in disabled and neither verification nor an existing-user notification.

The registration page treats `usePasswordRegistration().isSuccess` as request acceptance only. A refreshed session navigates signed-in users into the application. Visitors who remain signed out see neutral sign-in and recovery guidance, without an account-creation or email-delivery promise. Applications customizing this page must keep that distinction.

## Existing installations of the distributed plugin

If the application still declares `@nocobase/app-plugin-distributed`, remove it with `pnpm nocobase plugin remove @nocobase/app-plugin-distributed` to clean up its registration, dependency and synchronized Skill. The plugin owns no tables; shared backend configuration belongs to the application. To keep the readiness page, first confirm access to the Pro replacement, then register `@nocobase/app-plugin-cluster-readiness` in the same update and change any custom imports or route overrides to use the new package name. The settings URL, status API and existing page grant carry over.
