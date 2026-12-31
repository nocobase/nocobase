# @nocobase/app-plugin-foundation

Adds System settings › System › Plugins: the plugins an application uses, their versions and states, grouped as enabled and not enabled, with the commands that enable, update or disable each one. The page changes nothing itself, because enabling or disabling a plugin changes the application's code and takes effect after a restart; it has no detail pages. In Community applications (`ce`), it also adds System settings › System › Edition and support, showing what the commercial editions add and linking to Customer Portal, pricing, contact and the community forum.

## Registering the plugin

```ts
// server/plugins.ts
import foundation from '@nocobase/app-plugin-foundation/server';

// client/plugins.ts
import foundation from '@nocobase/app-plugin-foundation/client';
// foundation() reads the application edition published by the server; pass { edition } to set it explicitly.
```

The plugin needs the authentication and authorization plugins, which every application built from the default template registers. Its page reads the query cache the application's routes provide. It contributes no CLI commands or build hooks, and registers the `foundation` configuration section automatically on the server (`foundation.partner.code`, mapped from `NOCOBASE_PARTNER_CODE` and published to the browser for the Customer Portal referral link).

The pages are `/settings/plugins` (route id `@nocobase/app-plugin-foundation:plugins`) and, in Community applications, `/settings/edition` (route id `@nocobase/app-plugin-foundation:edition`, gated by `page:settings.edition/access`). The earlier `/settings/foundation`, `/settings/capabilities` and `/settings/capabilities/:entryId` addresses open the plugins page. An application replaces a page with `routeComponentOverrides` for its route id; `usePlugins()` from the client entry reads the plugins data.

## Who can see it

`page:settings.plugins/access` controls the menu entry and the page. `GET /api/foundation/plugins` requires `foundation.plugins/read` (exported as `PLUGINS_ACCESS`) and answers `403` without it. A scoped key can read the list without a page grant.

## What it lists

`GET /api/foundation/plugins?client=<package>…` lists every `app-plugin-*` and `app-portal-*` package the application declares in `package.json` or registers, with its installed version, where it comes from, the `title`, `description`, `docs` (web addresses only), `edition` and `pluginPolicy` its `package.json` declares under `nocobase`, its registration state, the plugins it requires and the application files that would still import it once `plugin unregister` removed its registrations. That check simulates the same edit of `client/plugins.ts`, `server/plugins.ts` and `cli/plugins.ts` the command makes and reads what remains, so the page withholds the disable command exactly when the command would refuse; parse results are cached per file while its text is unchanged. A deployment has no source and leaves the list empty: its disable command is copied into the source project, where the command line checks it. The browser passes the packages its application registers in `client`, since only it knows them. The response carries `Cache-Control: private, no-store`. A deployment's manifests are read once per process; a source checkout is read again on every request, so a plugin registered under `pnpm dev` shows after a refresh. A failed read is reported to that request and never cached. Installed packages are looked up from the application to its workspace root and no further. A request runs one authorization check and no database query.

The state is the one `pnpm nocobase plugin inspect <name>` reports, computed by the same `classifyPluginRegistration` from `@nocobase/app-server/plugins`:

| Page                       | `plugin inspect`           | Meaning                                                                    |
| -------------------------- | -------------------------- | -------------------------------------------------------------------------- |
| Enabled                    | `registered`               | Registered by the application.                                             |
| Enabled · Skills only      | `registered`, `skillsOnly` | Ships only Agent Skills; declaring it in `dependencies` enables it.        |
| Not enabled                | `unregistered`             | Declared in `dependencies`, not registered.                                |
| Not enabled · Preinstalled | `preinstalled`             | Declared in `devDependencies`, so a deployed application does not have it. |
| Enabled · Needs attention  | `inconsistent`             | See below.                                                                 |

Plugins needing attention are listed first, each with the reason in plain words:

- **Only partly enabled** (`PARTIALLY_REGISTERED`): the package exports entries for several of the client, server and CLI composition roots but only some register it; the page says whether its pages, its data or its commands are missing.
- **Not included when deploying** (`REGISTERED_DEV_DEPENDENCY`): registered but declared in `devDependencies`.
- **Not declared** (`DEPENDENCY_MISSING`): registered but missing from `package.json`.
- **A plugin it requires is not enabled**: an `@nocobase/app-plugin-*` dependency or non-optional peer dependency is not registered.

Running `pnpm nocobase plugin register` again fixes each of them. "How to enable" gives that command for a plugin that is not enabled, with the plugins it requires first, such as `pnpm nocobase plugin register agents knowledge`, and lists its optional plugins apart. "Commands" shows repairing, updating and, set apart, disabling an enabled plugin, each command in its own block with its own copy button. The disable command is withheld, with the reason, while enabled plugins require it (all of them, through others too, in the order to disable them), while the application's own code imports it, or while its declaration is missing. Commands start with the application's package manager.

A deployed application, whose `package.json` records `nocobase.builtAt`, installs only `dependencies`. New builds also record display metadata for development plugins in `nocobase.developmentPlugins`, so the page can list them under Not enabled. Rebuild older deployments to include those plugins. It reads what the CLI registers from the `cli/plugins.json` `pnpm build` writes; a deployment built before that file existed shows a plugin only the CLI could register as "Can't tell · Rebuild", with no command, until it is rebuilt.

### Where a plugin comes from

`source` tells the application's own plugins from the ones it installs. `resolvePluginSource` from `@nocobase/app-server/plugins` decides it for the page, for `plugin.source` in `pnpm nocobase plugin inspect <name> --json` and for `pnpm build`:

| `source`      | Meaning                                                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `custom`      | The package's real directory, or the directory its `file:` or `link:` declaration names, is inside the application and outside `node_modules`. It wins over the name, `@nocobase/` included. |
| `official`    | Any other package in the `@nocobase` scope.                                                                                                                                                  |
| `third-party` | Any other package.                                                                                                                                                                           |
| `unknown`     | Only in a deployment whose build did not record the source. Rebuild it to tell.                                                                                                              |

A build vendors workspace packages, so a deployment cannot work this out itself: `pnpm build` records it for `dependencies` and `devDependencies` in `nocobase.pluginSources` of `dist/package.json`. The page marks custom and third-party plugins with a badge. When there is at least one, a source filter combines with the state filter and the search; on a phone it is in the filter sheet. Each filter counts what it would show beside the other's choice, and the choice stays in the address as `source`. An official or unknown source has no badge.

## Upgrading from the App Foundation overview

Earlier versions scanned the application and showed a capability overview and guide. Those pages, the scan, its snapshot table, the `foundation modules build` command with its build hook, the `foundation` configuration section (`FOUNDATION_SCAN_ON_START`) and the `./capability-guide`, `./cli`, `./config` and `./client/pages` exports are gone. Remove the plugin from `cli/plugins.ts`, delete `server/config/foundation.ts` and its entry in `server/config/index.ts`, and call `foundation()` without options in `client/plugins.ts`. The migration `202611220001_drop_foundation_snapshots` drops the `foundationSnapshots` table.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject foundation --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject foundation plugins foundationListPlugins`. The application loads its copy in place of the original.

Pages: `plugins`, `edition`, `legacyFoundation`, `legacyCapabilities`, `legacyCapabilityDetail`.
