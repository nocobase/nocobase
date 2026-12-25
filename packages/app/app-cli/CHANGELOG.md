# @nocobase/app-cli

## 3.0.0-beta.5

### Patch Changes

- 71dbb67: Remove circular imports in the CLI and app host, share CLI response error handling, and remove unused Docker archive readers.
- Updated dependencies [2632174]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4f91786]
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/db@3.0.0-beta.4

## 3.0.0-beta.4

### Patch Changes

- e1b1e1c: Reduce deployment sizes for applications using Agents or Knowledge by extracting PPTX slide text without installing OCR or a second PDF engine.
- f04a12b: A named configuration entry whose name ends in a word such as `key`, `token`, `secret` or `password`, for example the authenticator `api-key` or `corp-token`, is no longer treated as a secret as a whole. Its settings are listed, changed and deleted like those of any other entry, and only its secret fields are masked and sealed.
- Updated dependencies [f04a12b]
- Updated dependencies [f04a12b]
- Updated dependencies [41becc5]
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/db@3.0.0-beta.3

## 3.0.0-beta.3

### Minor Changes

- 23d57bf: Tell a project's own plugins from official and third-party ones: the plugins page marks and filters them, `GET /api/foundation/plugins` and `plugin inspect` return `source`, and `pnpm build` records it for deployments.

### Patch Changes

- e15894b: Let a plugin list exported entries it has deprecated in `nocobase.deprecatedEntries`. The plugins page and `plugin inspect` no longer report such an entry as missing, `plugin register` no longer writes it, and applications that still register it keep working. The Scheduled jobs plugin declares its `./cli` entry deprecated, so new applications no longer see it reported as only partly enabled.
- e3fd0f2: Fix production builds of dev-local applications that use both local packages and framework dependencies from the enclosing workspace.
- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [eac8722]
- Updated dependencies [3900b4a]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [c3c9b2a]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/dev-config@3.0.0-beta.2
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/backup@3.0.0-beta.2

## 3.0.0-beta.2

### Patch Changes

- 9f3a395: Create versioned approval forms, route requests to reviewers in sequence or in parallel, and track progress in the approval center. Reviewers receive notifications when a request needs their attention.
- dacd417: Mark `@nocobase/app-plugin-organization` as `deprecated` (`nocobase.pluginPolicy: "deprecated"`) in its package manifest, README, and Agent Skill, update application development and upgrade Skills to recommend `@nocobase/app-plugin-department` for new applications, and add a Department replacement hint when `nocobase plugin register` rejects first-time registration of `@nocobase/app-plugin-organization` or `@nocobase/app-plugin-organization-pro`.
- 1ae63e1: Exclude local link: and workspace: overrides from standalone deployments so dependencies can install outside the source workspace.
- 3dac135: Require --allow-deprecated to register a deprecated plugin for the first time and suggest a supported replacement.
- Updated dependencies [98d78bc]
- Updated dependencies [f45dcee]
  - @nocobase/app-server@5.0.0-beta.25

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [29323f4]
- Updated dependencies [94a6905]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [8b26c0e]
- Updated dependencies [1fce6dc]
- Updated dependencies [3c72762]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/tar@3.0.0-beta.1
  - @nocobase/backup@3.0.0-beta.1
  - @nocobase/cli-envelope@3.0.0-beta.1
  - @nocobase/config@3.0.0-beta.1
  - @nocobase/dev-config@3.0.0-beta.1
  - @nocobase/logging@3.0.0-beta.1
  - @nocobase/secrets@3.0.0-beta.1

## 3.0.0-beta.0

## 1.0.0-beta.55

### Patch Changes

- ed9e0cb: Back up and restore only the configured KingbaseES schema, defaulting to public. Install matching sys_dump, sys_restore and ksql clients on the runtime node. The backup capabilities JSON now includes result.kingbase. Rebuild older applications with the updated CLI, server and backup library before deploying, backing up or restoring them on a new Host.
- 10b3e72: Speed up release packaging and installation with native tar and optional pigz, check archive entries before extraction, and include pigz in the default runtime image.
- 3965d60: CLI plugins can add commands to another plugin's topic with `extendsTopic`. The CLI reports mismatched manifest and entry declarations and skips extensions with a warning when their target plugin is missing, keeping help and other commands available. Client plugins can use `parent` to add children to layout routes that declare both `componentLoader` and `children`.
- Updated dependencies [ed9e0cb]
- Updated dependencies [10b3e72]
  - @nocobase/backup@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.23
  - @nocobase/tar@0.1.0-beta.0

## 1.0.0-beta.54

### Minor Changes

- eb4004e: Allow server plugins to declare configuration variants with isolated validation, redaction and storage policies. Add named entry helpers for settings routes and expose variant fields and write targets in configuration manifest and explain output.

### Patch Changes

- 56e12f7: Check secrets against the proposed provider type in `config set` so the CLI warns about shell history and catches environment variable names before saving. Document how to replace an entire entry when switching types in settings routes.
- 4c6ce56: Show the NocoBase Pro registry URL in `config init` and `config check` when the KingbaseES, Dameng, or OceanBase driver is missing.
- 998cdd5: Mark `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` as deprecated in the application development Skill (existing applications can continue using them, while new applications are no longer guided to probe or install them). Emit deprecation warnings from `nocobase plugin register` and `nocobase plugin inspect` when a plugin declares `nocobase.pluginPolicy: "deprecated"`, and include optional `plugin.pluginPolicy` in `plugin inspect --json` output.
- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/db@1.0.0-beta.35

## 1.0.0-beta.53

### Patch Changes

- 2a91b6b: Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.

  Keep the previous configuration when a dormant application fails the check. Docker reports image preparation errors separately and leaves active backups running during the check.

- Updated dependencies [2a91b6b]
  - @nocobase/backup@0.1.0-beta.3

## 1.0.0-beta.52

### Minor Changes

- 9190175: Back up and restore local application files without connecting to an external database, keeping remote disks as references.

### Patch Changes

- e9d3901: Build and package the current workspace server code and linked plugins when deploying a local Default application.
- Updated dependencies [6dfdd78]
- Updated dependencies [9190175]
  - @nocobase/app-server@5.0.0-beta.21

## 1.0.0-beta.51

### Patch Changes

- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

- f42755f: Keep the TypeScript standard library in production builds so plugins using the `typescript6` alias can resolve built-in globals during runtime type checks.
- 55ceadd: Limit hosted tenant PostgreSQL backups and restores to the tenant's configured schema and reject restores to a different schema.
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [55ceadd]
  - @nocobase/app-server@5.0.0-beta.20
  - @nocobase/backup@0.1.0-beta.2

## 1.0.0-beta.50

### Patch Changes

- 8f206ff: Stop the development server on initial backend startup failure or a port conflict, prevent requests from reaching another application, and keep watching for fixes after a failed reload.

## 1.0.0-beta.49

### Minor Changes

- 120b31c: Remove the built-in `file` configuration store (`config.store.type: file`, `config.store.path`, `config.store.shared`, `appFileConfigStore`, `CONFIG_STORE_FILE_UNDER_HOST`, and the `@nocobase/config/file-store` subpath export) and introduce `configStoreRegistryToken` with `ConfigStoreProvider` in `@nocobase/app-server` so plugins can register runtime configuration store backends selected by `config.store.type`, mirroring `configNotifierRegistryToken`.

  `ConfigStore` in `@nocobase/config` now supports optional `supportsSecrets?: boolean` (replacing hardcoded `store.name === 'file'` secret checks) and optional `shutdown?(): Promise<void>`, which `ConfigStoreProvider` invokes when the application shuts down. Store registrations in `configStoreRegistryToken` accept `{ requiresDatabase?, createNodeStatusReader? }`, binding `configNodeStatusReaderToken` only for the active store so multiple store plugins can coexist without colliding. Selecting an unregistered non-`none` `config.store.type` explicitly falls back to disabled writes with a `CONFIG_STORE_DISABLED` warning listing registered stores.

  `@nocobase/app-plugin-config` now registers the `database` store through `configStoreRegistryToken`, and its HTTP routes (`GET /api/config/status`, `POST /api/config/restart`, conflict handling) and `@nocobase/app-cli` (`config check`, `config status`, `config set|unset --target store`) resolve any registered store and optional node-status reader from the registry instead of hardcoding package names or store names. Updated the Default template's `config.example.yml` and the plugin development skill's configuration reference accordingly.

  Deployments that previously configured `config.store.type: file` (or `APP_CONFIG_STORE=file`) now fall back to disabled runtime writes (`none`) with a `CONFIG_STORE_DISABLED` warning, and values stored in the standalone YAML store file are no longer loaded; move those values into `config.yml`, environment variables, or a registered configuration store such as `config.store.type: database`.

### Patch Changes

- 9fcbd08: Run `nocobase authorization check` to find inconsistent page, action and record access declarations before starting an application.
- eecdac1: Show configuration write targets and revisions in one CLI lookup, discover settings by section, and report validation details and store-specific repair guidance.

  Configuration discovery keeps `editable` consistent across the CLI and API and exposes `storeWritable` in the CLI. The Default template uses `APP_LOG_LEVEL` for the log level override.

- 585f28e: Report missing configuration sections required by registered server plugins and their providers during configuration checks.
- 0be93bb: Manage named mailers, notification channels and mail providers through the runtime configuration API and CLI. Credentials are sealed per field and resetting an entry restores its deployment values.
- 4af2f32: The Plugins settings page no longer copies several commands at once: repairing, updating and, set apart, disabling an enabled plugin each have their own command block and copy button, so pasting an update or repair command can never disable the plugin. A copy that finishes after its dialog closed is no longer reported as copied in the next one, and the result is announced to screen readers. The disable command is withheld, with the reason, while enabled plugins still require the plugin (all of them, through other plugins too, in the order to disable them), while the application's own code imports it, or while its `package.json` declaration is missing; the enable command leaves optional plugins out and lists them apart. Commands start with the application's package manager.

  A plugin's requirements now include the plugins it lists in `dependencies`, not only its non-optional peers, and an optional peer is never reported as a missing requirement. `classifyPluginRegistration` treats a plugin registered in some of its client, server and CLI composition roots but not all as `PARTIALLY_REGISTERED`, including a missing CLI registration, and returns the entries left out in `unregisteredEntries`; the page and `plugin inspect` say which part is missing.

  `GET /api/foundation/plugins` answers with `Cache-Control: private, no-store`, rejects an empty or overlong `client` name, returns each plugin's `edition`, `pluginPolicy`, `unregisteredEntries` and `referencedBy` and the application's `packageManager`, and passes on documentation links only with `http:` or `https:` addresses. A failed manifest read is reported to that request and no longer cached as a missing plugin, a source checkout is read again on every request so a plugin registered under `pnpm dev` shows after a refresh, installed plugins are looked up no further than the application's workspace root, and the application's `package.json` beside the server directory is preferred over one at the archive root. `PluginSchema` and `PluginsMetaSchema` are exported as `ZodObject`s so an ejected route can extend them.

  The page uses the standard page header with a Refresh button, keeps the loaded list with a notice when a refresh fails, tells an expired session and a missing permission apart from a failure, keeps the Needs attention filter selectable after nothing needs attention, offers Clear filters on an empty result, keeps the filter and search in the address, and follows the current list and language in an open dialog. It shows the edition a commercial plugin needs and marks a deprecated one, tells a preinstalled development dependency apart from a plugin that is only declared, stacks plugins below 1024px instead of squeezing their titles, uses theme status colors, translates the dialog's close button, and is available in Korean and Russian, for 12 languages.

  `plugin register` refuses to enable a plugin while a non-optional plugin peer is neither registered nor named in the same command (`PLUGIN_REQUIREMENT_MISSING`). `plugin remove` refuses, like `plugin unregister`, while a registered plugin requires the plugin or the application's own code imports it. `plugin update` accepts a plugin the application only declares, such as a Skills-only plugin. `pnpm build` records each development plugin's `edition`, `pluginPolicy` and plugin dependencies for the deployed Plugins page.

  `@nocobase/app-server/plugins/source-entries` now holds the composition-root editor `plugin register` and `plugin unregister` use (`listPluginSourceEntries`, `addPluginSourceEntry` and `removePluginSourceEntry`), and `findPluginSourceReferences` from `@nocobase/app-server/plugins` removes a plugin's registrations in memory with that same edit and counts every runtime import left in the application's code, including a default import the registration array does not use, so in a source checkout the page withholds the disable command exactly when `plugin unregister` and `plugin remove` refuse; parse results are cached per file while its text is unchanged. A deployed Plugins page offers the disable command directly: it is run in the source project, where the command line checks it. `plugin register` also requires the plugins a plugin lists in `dependencies`, and counts a declared Skills-only plugin as enabled. A deployment's record of a development plugin no longer counts an entry its `exports` exclude with `null`. A partly registered plugin names each part left out — its pages, its data and API, or its commands — and a failed workspace lookup is retried on the next request.

- bfc4951: Route configuration edits automatically, report shadowed writes, and support validated JSON batches. Scripts that relied on the implicit file target for writable settings should pass `--target file`.
- 585f28e: Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
- 9dc1490: Show automatic sign-in and model token limits with their actual values, editor types and pending restart paths. Allow administrators to read explicitly declared non-secret scalars without publishing them to anonymous users.
- 5e0140d: Resolve workspace TypeScript imports when running plugin commands from outside an application.
- Updated dependencies [ead00ec]
- Updated dependencies [585f28e]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [18a8c01]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [585f28e]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [585f28e]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [9dc1490]
  - @nocobase/secrets@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/config@0.1.0-beta.6
  - @nocobase/db@1.0.0-beta.34

## 1.0.0-beta.48

### Minor Changes

- 6ae54eb: Declare which configuration paths are writable, how changes apply, which paths are secret, and which fields each driver accepts. Export those declarations and path types in a value-free build manifest, and report fields that do not belong to the selected variant.
- a74b558: The runtime configuration store stays off by default (`config.store.type: none`); set `config.store.type: database` or `APP_CONFIG_STORE=database` to turn it on.

  The configuration plugin serves `GET` and `PATCH /api/config`, `GET /api/config/status` and `POST /api/config/restart`, guarded by the new «Application configuration · View / Change» permission (`settings:config.application`, `read` / `update`) and closed to the built-in Agent. Each item reports the redacted value the running instance uses (with the value after a restart as `pendingValue`), source, default without the store (`baseValue`, `baseSource`), a stored value a higher layer hides, a `status` (`default`, `customized`, `pendingRestart`, `lockedByEnv`, `readonly`) and the store operations the caller may perform. Writes return `takesEffect` (`now`, `restart`, `restartAll`, `shadowed`) with a `hint`; `changed` says whether the store changed and `changedPaths` lists the paths; a value an environment variable shadows is saved and reported with the variable instead of being refused, writing the current value changes nothing, and writing the default keeps the entry with a `CONFIG_STORE_EQUALS_BASE` warning. Audit records of `config.update` and `config.restart` carry paths, operations, revisions and the restart scope, never values.

  Instances share changes through a configuration notifier (`configNotifierRegistryToken`, `configNotifierToken`; the built-in `inProcess` adapter reaches one process, and a plugin registers one that reaches every instance) and poll the store revision every `config.sync.pollIntervalMs` (`APP_CONFIG_SYNC_POLL_MS`, 30 seconds by default). Each instance records its revision, pending restarts and errors in the `configNodes` table under `config.node.id` (`APP_CONFIG_NODE_ID`). `restartOrchestratorToken` lets a Host or cluster plugin restart instances. `app.config.items()` and `app.config.revisions()` describe the configuration for these entry points.

  The CLI writes the store without a running server with `config set|unset --target store`, reads node status from the database with `config status`, explains a value layer by layer with `config get --explain`, lists values by state with `config list --status`, and moves stored values between environments with `config store export|import|clear`, keeping sensitive values, connection-string credentials, copies of secrets and keys below a sensitive name sealed. The plugin's permission labels are translated into every supported language. `config get --json` reports sources as the API does: a deployment source is `deployment` with its `sourceName` instead of `file`, and each item lists its store `actions`. Every committed `app.config.update()` call, not only the API, announces the change to other instances and records the node's status.

- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.
- 14b10c0: Check and export an application's OpenAPI document from the CLI using temporary SQLite databases and local queue, job and realtime backends. The Default template's check now validates application routes with the same rules used in the source repository.

  When updating an existing Default application, syncing `nocobase openapi check` into `pnpm check` can surface issues in existing routes. If `tags` is missing, add the plugin name in PascalCase to the `tags` array in `describeRoute()`. Add a short `summary` and a stable `operationId` in `describeRoute()` where either is missing. Give each operation its own ID if two routes reuse one. For a business GET available to Agents, declare `runToken` in the route's security, accept scoped credentials, and map the CLI action to the route's permission. For a GET that stays closed to Agents, add a reason in `x-agent-read-opt-out` on that endpoint. Rerun `pnpm check` after the fixes.

### Patch Changes

- ab409f6: Harden runtime configuration writes: keys below a secret-looking mapping are named by their public parent in diffs, status, update results, audit records, provenance and validation issues, whose messages also mask such keys; a connection string with a credential is sealed in the database store, refused by the YAML store and redacted in every output, including libpq key-value strings with quotes or semicolons in values, semicolon strings with unparsable tokens and JDBC URLs. Node status no longer comes back after an instance stops, uses time-zone-aware timestamps and never counts a node that refused the latest revision as applied. The configuration routes answer for the YAML store, no store and no database with a clear error or the right revision, and a restart is audited with its outcome. On the command line, `config store clear` also removes entries the store cannot open and entries the configuration ignores and checks `--if-revision` and `--path` when nothing matches; store commands and `config status` work while the configuration is invalid so it can be repaired; `config get` and `config list` conceal copies of secrets an environment variable overrides and show published leaves below secret-looking names; `config list` reports warnings and the values an instance starting now runs with; `config unset` reports a stored value that still decides the path; and `config store export` reports entries it could not open and replaces an existing file atomically with owner-only permissions.
- 4462812: A sealed configuration store value that the configured secrets keys cannot open, or plain text stored at a secret path, no longer stops the application: the path falls back to the value below the store, startup logs `CONFIG_STORE_UNSEALABLE` with only the path and reason, `config check` lists the path with a fix, and setting or unsetting the path replaces the entry without opening it. `@nocobase/app-plugin-config/server` exports `renameConfigStoreEntry()` and `removeConfigStoreEntry()` for plugin migrations that rename or remove a writable field, migrations can resolve the secrets service, and the plugin development Skill requires such a migration in the same change.
- 0caea49: Mask sensitive URL query parameters and key-value connection string properties in `config get`, and redact exact copies of known secret values. Allow `config set` to create children beneath null YAML values while preserving comments.

  `config get --json` now returns `status: "success"` where it previously returned `"success-noop"`. For configuration commands, dry runs and writes that leave the file unchanged still return `"success-noop"`.

- 6ce66a2: Give OpenAPI checks actionable business permission guidance, quiet temporary application logs unless requested, and explain how to match the exported session cookie name to a running application.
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
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/config@0.1.0-beta.5
  - @nocobase/logging@0.1.0-beta.9

## 1.0.0-beta.47

### Minor Changes

- ba83269: Add a comment-preserving YAML editor at `@nocobase/config/yaml-editor` and expose `ConfigChange` from `@nocobase/config`.

  Add `config get` to inspect effective values with redacted secrets and `config unset` to remove YAML keys. Both write commands now support `--dry-run` and `--if-revision`. Under `--json`, the shared envelope is unchanged and configuration commands report their structured fields under `result.data`. For compatibility, `config set` also retains `result.configFile` and `result.changed`. Its data adds `revision`, `created`, `unchanged`, `unknownToDefaults`, `shadowed` and `unconfirmed`. The new unset data carries `configFile`, `revision`, `removed`, `missing`, `fallback`, `shadowed` and `unconfirmed`. Both writes add `planned` on a dry run. Get returns `revision`, `items` and `missing`. A dry run or a command that changes no file reports `success-noop`.

  `config get` redacts URLs with passwords, including those inside lists. A write blocked by an existing lock reports `CONFIG_FILE_LOCKED` with `error.details.lockPath`.

  Document configuration inspection, previews, revision checks and fallbacks in the application development and deployment Skills.

- c48fc3c: An application can take over a page or an API route it does not own. `nocobase plugin eject <package> <unit...>` copies a plugin's page or endpoint into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and generates the registrations in `client/overrides/index.ts` and `server/overrides/index.ts`; `--list`, `--status`, `--merged`, `--check`, `--sync` and `--remove` list, compare, record, verify, regenerate and undo. A route that cannot be ejected is overridden by a module written by hand under `server/overrides/_app/`.

  The server runtime definition accepts `apiRouteOverrides`: each route takes the place of the plugin or framework route with the same method and path, in place, or takes a single path under a catch-all route such as `/auth/*`. Start fails when an override matches nothing and when an endpoint is overridden twice, and `Application#overriddenApiRoutes` lists what was taken over. A client route component override keeps the route's presentation with `presentation: 'inherit'`.

  User management is the first plugin written this way: every endpoint is one route file built from `@nocobase/app-plugin-users/server/route-kit`, the Users list and the user form are thin pages built from exported hooks and components, the client is published as TypeScript source with declarations, and the package ships its server source. On a phone the Users list now keeps its table rather than showing a card per user. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`.

  The Default template wires both registration modules into its runtime and tests that every overridden route requires sign-in and that the directories match their registrations, with `requestOverriddenApiRoutesAnonymously()` and the `application` option of `renderWithApp()` from `@nocobase/app-testing`. The application, upgrade, plugin development and Users Skills describe the workflow.

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
- Updated dependencies [ba83269]
- Updated dependencies [c48fc3c]
  - @nocobase/config@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.17

## 1.0.0-beta.46

### Minor Changes

- 049ce37: Support configurable CLI distribution paths and package installed Node.js CLI products with `nocobase cli build --package`.

### Patch Changes

- a5b0f1d: Fix a Windows development startup timeout when Vite inherits the dev worker's input pipe.
- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
  - @nocobase/app-server@5.0.0-beta.16

## 1.0.0-beta.45

### Patch Changes

- dbf19f9: Keep esbuild's statically linked `@esbuild/linux-x64` when building for `linux-x64-musl` instead of dropping it, and pick the target's member of a scoped platform set by the `os`, `cpu` and `libc` it declares, as an install on the target would. Other plain `linux-<arch>` packages are still treated as glibc builds.
- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
- Updated dependencies [65e2003]
  - @nocobase/dev-config@0.1.0-beta.29
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/db@1.0.0-beta.32

## 1.0.0-beta.44

### Patch Changes

- 93313a4: Raise the supported dependency floors for Cross Spawn, MySQL, SQL Server, and the Web Push HTTP client to include upstream security fixes.
- 18fc7f3: Update i18next and unstorage with security fixes. Keep empty translations and use compatible React bindings. Update the runner and new applications to pnpm 11.28.5 for lockfile validation. Build template workspace dependencies from the workspace root so staged reference applications can be packaged with pnpm 11.28.5.
- Updated dependencies [93313a4]
  - @nocobase/backup@0.1.0-beta.1
  - @nocobase/app-server@5.0.0-beta.14

## 1.0.0-beta.43

### Patch Changes

- f2abfd0: Use a patched Vite version and bind development servers to loopback by default. Set `APP_VITE_DEV_HOST=0.0.0.0` and `APP_SERVER_HOST=0.0.0.0` to share a full-stack development app on your local network.
- Updated dependencies [f2abfd0]
- Updated dependencies [10906e8]
  - @nocobase/dev-config@0.1.0-beta.28
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/db@1.0.0-beta.32

## 1.0.0-beta.42

### Minor Changes

- 16eddb5: Capture application pages from an isolated development instance with `nocobase screenshot`. Use a temporary SQLite database and Vite cache, capture multiple viewports and locales, and reuse a warm instance when iterating on the interface. Chromium is checked before starting the app, and captures synchronize the account theme before opening the page. Reused instances get their original account preferences back after capture.

### Patch Changes

- e564cf0: Speed up application builds and type checks with native TypeScript and incremental checking. Keep the TypeScript 6 compiler API available and avoid loading server-only types through browser-facing demo, authentication, and file contracts.
- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 91beb98: Use a shared TypeScript project graph for framework builds and keep incremental build metadata outside the published packages.
- 404c4c1: Build and typecheck new applications and plugins with native TypeScript 7. The App CLI continues to support applications using TypeScript 6 and the optional compatibility compiler.
- Updated dependencies [ee148ef]
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [404c4c1]
- Updated dependencies [16eddb5]
- Updated dependencies [91beb98]
  - @nocobase/dev-config@0.1.0-beta.27
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32

## 1.0.0-beta.41

### Patch Changes

- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [52d0b0d]
- Updated dependencies [9acf418]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/secrets@0.1.0-beta.2

## 1.0.0-beta.40

### Patch Changes

- 89c4785: List development dependency plugins under Not enabled in deployed applications without installing them as production dependencies.

## 1.0.0-beta.39

### Minor Changes

- 28a7606: Add built-in backup commands, disk-specific path exclusions, and application compatibility checks for restore.

### Patch Changes

- Updated dependencies [28a7606]
- Updated dependencies [28a7606]
  - @nocobase/app-server@5.0.0-beta.10
  - @nocobase/backup@0.1.0-beta.0

## 1.0.0-beta.38

### Minor Changes

- a6b9b74: `classifyPluginRegistration` from `@nocobase/app-server/plugins` decides a plugin's registration state from its facts, so `pnpm nocobase plugin inspect` and the App Foundation plugins page agree. `listCliPluginRegistrations` parses a `cli/plugins.ts` with the application's TypeScript compiler and lists the packages passed to `defineCliPlugins([...])`, ignoring unused imports and anything in comments, strings, template literals or regular expressions; `plugin inspect` reads the CLI registration through it. `pnpm build` writes that list to `dist/cli/plugins.json`, which `readCliPluginRegistrations` reads in a deployment, where neither `cli/plugins.ts` nor TypeScript exists. `plugin inspect` now reports `PARTIALLY_REGISTERED` for a plugin with both client and server entries that only one of `client/plugins.ts` and `server/plugins.ts` registers, and reports a plugin that ships only Agent Skills as `registered` (with `registration.skillsOnly: true`) when the application declares it in `dependencies`, where it used to report `unregistered`. `plugin register` accepts several names and registers them in order, such as `plugin register agents knowledge`; with more than one, `--json` returns `{ plugins: [...] }`. Every name is checked before anything is written, and when one fails part way the error's `details` lists the plugins already registered, the one that failed and those not attempted. A vendored workspace plugin's runtime `package.json` in `dist/` keeps the application plugins it requires as `peerDependencies`, in any scope that follows the plugin naming rule.

### Patch Changes

- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/dev-config@0.1.0-beta.26
  - @nocobase/db@1.0.0-beta.30

## 1.0.0-beta.37

### Minor Changes

- a727ebe: Preinstall plugins with their Skills, unregister them while retaining the development dependency, and use plugin remove for a complete uninstall. Create apps from Professional and Enterprise template packages by alias. Default preinstalls Web Push and its Skill for opt-in registration. Default preinstalls SQLite, PostgreSQL, MySQL, SQL Server and Oracle as development dependencies. Source configuration promotes the selected driver. Configuration checks, migrations and builds report missing production driver declarations and how to fix them. The application upgrade Skill covers Community to Professional or Enterprise and Professional to Enterprise while preserving existing plugin registrations and database choices.

### Patch Changes

- 858fcc4: Stop copying development runtime settings into dist/.env. Exclude application runtime configuration and storage from deployment archives, and preserve the previous archive if packing fails. Deployments must provide their listener settings through external configuration or environment variables.
- b83a645: Default missing applied migration sources to warnings instead of errors, with an `onMissingSource: 'error'` option for strict validation. Downgrades within participating packages still fail. Preserve missing migration history and report warnings in database commands and startup logs. Rollback validates only its target batch and lists every missing or irreversible migration before executing any down operation, with recovery guidance.

  Compare migration filename timestamps for downgrade detection independently of parameter target hashes. Validate applications with applied history even when all migration directories have disappeared, while continuing to skip empty applications.

  An explicitly configured migration directory that no longer exists is now checked against the migration history when tasks run, rather than rejected while planning: an application with history follows the missing-source policy, while a mistyped path on an application that never migrated still fails before any storage is touched.

- Updated dependencies [e830c36]
- Updated dependencies [b737800]
- Updated dependencies [a727ebe]
- Updated dependencies [b83a645]
  - @nocobase/app-server@5.0.0-beta.8
  - @nocobase/db@1.0.0-beta.29

## 1.0.0-beta.36

### Minor Changes

- 8339722: Allow CLI extensions to register a command at their topic root, including development-only root commands excluded from production applications.

### Patch Changes

- 8339722: Synchronize application development Skills from installed CLI extensions while keeping standalone branded CLI Skills separate.
- Updated dependencies [38854ec]
- Updated dependencies [8339722]
  - @nocobase/app-server@5.0.0-beta.7

## 1.0.0-beta.35

### Patch Changes

- dd0a34f: Use pnpm 11.11.0 for source and generated application builds. Its remote tarball integrity handling allows production installations of the official patched SheetJS distribution; applications using that distribution should update their packageManager pin before building with pnpm 11.
- dd0a34f: Keep fresh production installations on patched argparse 1 and ansi-regex 5 releases. Upgrading argparse within its compatible major removes the vulnerable Lodash 3 dependency without forcing Lodash across major versions.
- dd0a34f: Keep official tarball dependency sources and workspace security overrides in standalone deployments. Include catalogs referenced by overrides so a production install retains the tested dependency constraints.
- @nocobase/app-server@5.0.0-beta.5

## 1.0.0-beta.34

### Patch Changes

- a6b6b7c: Build only an application's workspace dependencies without traversing dependency test fixtures, limit dependency build concurrency, and provide a default 6 GiB compiler heap.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5

## 1.0.0-beta.33

### Minor Changes

- 2d18eb2: Support named connection contributions with database/<connection> migration and seed directories, keeping legacy flat plugin tasks on the default connection. Support application-owned database task coordination and pending-task selection while retaining complete history validation. Expose the database task lease for module lifecycle operations, recognize scoped app-plugin and app-module packages in CLI registration, removal and Skills, preserve third-party dependency patches in standalone builds, and prevent explicitly stopped deployments from restarting on incoming traffic while retaining their backend resource cleanup. Pass the complete connection inventory through both startup and CLI coordination.
- 3642d82: Add application-local database preparation hooks and use the same storage preparation, reset, hook and migration/Seed phases with or without hooks. Fresh runs now reset all selected migration targets before any business task, with no cross-connection rollback. Report preparation failures and confirmed resets without expanding successful CLI JSON output.

### Patch Changes

- 6a51d28: Recognize scoped app-portal packages in registration, updates, removal, CLI topics and skill synchronization and replace the unpublished app-module package spelling.
- Updated dependencies [2d18eb2]
- Updated dependencies [3642d82]
  - @nocobase/db@1.0.0-beta.27
  - @nocobase/app-server@5.0.0-beta.3

## 1.0.0-beta.32

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0

## 1.0.0-beta.31

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@4.0.0-beta.0

## 1.0.0-beta.30

### Minor Changes

- 07b14c0: `pnpm build --tar` also packs the application's `Dockerfile` and `Dockerfile.dockerignore` when it has them, so a server builds the image from the release archive alone with `docker build --build-arg DIST=prebuilt .` in the extracted directory, without the sources or a registry.

### Patch Changes

- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/db@1.0.0-beta.23

## 1.0.0-beta.29

### Patch Changes

- 82aa791: Create plugins directly in an existing application's `packages/` workspace without a NocoBase source checkout. Resolve generated dependencies against the application's installed versions, preserve workspace settings, connect the local dependency, and report application edits and resolved dependencies in the JSON generation plan. Keep runtime registration explicit and preserve source-repository generation.

  Support custom scoped `app-plugin-*` names in generation and plugin management. Keep package-manager progress on stderr so `create-plugin --json` always prints one result document. App-local generated plugins are private by default.

  Preserve application configuration during failed plugin generation with staged atomic replacements and rollback backups. Reject plugin names already declared as optional dependencies and resolve runtime-provided dependencies through pnpm symlinks.

  Keep generated plugins and committed application configuration when temporary-file cleanup fails, report remaining directories on stderr, and preserve the original error if generation already failed.

- df09e63: Ship plugin development guidance with the App's installed Skills, reserve its existing name for @nocobase/app-skills, and guide upgrades through verifying the project replacement before retiring old global installations. Update application and plugin entry points to use the version-matched project Skill.

  Synchronize project Skills as real copies, exclude dependencies installed inside executable examples, and preserve the targets of older project links during migration.

## 1.0.0-beta.28

### Patch Changes

- 7770b46: Support internal workspace packages while keeping the application at the project root. Generate workspace package patterns, build dependencies before client compilation, watch reachable internal sources, and document independent package checks and deployment exports.
- 7770b46: Provide a runnable internal workspace package example with declaration watching, clarify the single-application layout, and fail package checks when an internal package lacks its check script. Keep the public development listener available during server restarts so shared-source HMR requests can wait for the replacement backend.

## 1.0.0-beta.27

### Patch Changes

- 5b72947: Extract the Node.js that `nocobase cli build` packs inside its cache rather than the system temporary directory, so the build no longer fails with EXDEV where `/tmp` is a separate filesystem, such as on GitHub's ubuntu-26.04 runners.
- Updated dependencies [0c5c4ff]
  - @nocobase/app-server@3.0.0-beta.3

## 1.0.0-beta.26

### Patch Changes

- 8b30952: Isolate application command test storage in the test configuration directory. Respect the application mount path in test router links and navigation, and clean up runtime configuration immediately when initialization or rendering fails. Preserve the original failure when cleanup also fails, without reporting handled cleanup failures again at test completion. Document the test helpers' storage, routing and cleanup contracts.
- 4f0d96e: Add opt-in native OnlineAgent Skills and application-branded CLI execution using an isolated, lazily created just-bash environment. Load current Skill support trees, support virtual parameter files and read bindings, retain existing business authorization, and release execution resources across stop, approval and retryable finalization without replaying writes.

  Redact execution credentials and declare intentionally disabled optional archive-native build scripts in workspace, generated-application and deployment installation policies.

- Updated dependencies [62da032]
  - @nocobase/app-server@3.0.0-beta.1

## 1.0.0-beta.25

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/dev-config@0.1.0-beta.24
  - @nocobase/db@1.0.0-beta.21

## 1.0.0-beta.24

### Patch Changes

- 00b85da: Pack CLI and runner distribution archives without host extended attributes, preventing repeated LIBARCHIVE warnings during installation with GNU tar while preserving extraction errors.

## 1.0.0-beta.23

### Patch Changes

- 98b3862: Identify Dameng, KingbaseES and OceanBase as NocoBase Pro commercial drivers when selecting or initializing a database. Report commercial license and private registry requirements before configuration, including JSON warnings and missing-driver errors.
- 525ace4: Declare the workspace packages the tests read as devDependencies instead of reaching into their directories, and add a test to each application template that checks `config.example.yml` still has what `nocobase config init` relies on.
- Updated dependencies [98b3862]
- Updated dependencies [5fe8773]
- Updated dependencies [b22d999]
- Updated dependencies [0037dd2]
- Updated dependencies [eb4b081]
- Updated dependencies [14b7aec]
- Updated dependencies [49f61b9]
- Updated dependencies [0037dd2]
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/app-server@2.0.0-beta.8
  - @nocobase/dev-config@0.1.0-beta.23

## 1.0.0-beta.22

### Patch Changes

- 69e212c: Move KingbaseES, Dameng and OceanBase driver ownership to NocoBase Pro while preserving optional peer dependencies, automatic loading and CLI configuration support. Install the selected driver through the Pro registry in the application's production dependencies and rebuild deployments; explicit driver registration remains optional. Test fixtures resolve external dialect provisioners from the consuming project.
- Updated dependencies [69e212c]
- Updated dependencies [943a9a8]
- Updated dependencies [943a9a8]
- Updated dependencies [1cd749c]
- Updated dependencies [bdb0581]
- Updated dependencies [9b946f4]
  - @nocobase/app-server@2.0.0-beta.7
  - @nocobase/db@1.0.0-beta.20

## 1.0.0-beta.21

### Patch Changes

- e6dd56e: Generated applications now commit `.agents/rules/`, the application's own agent guidance, while the rest of `.agents/` stays ignored: `create-app` writes `/.agents/*` followed by `!/.agents/rules/` instead of `/.agents/`, and replaces a legacy `/.agents/` or `.agents/` line in a template's `.gitignore` rather than appending beside it, since git cannot re-include a path inside an excluded directory. The skills sync documentation now states that only `.agents/skills/` and its ownership file are generated state. An existing application that wants to commit `.agents/rules/` replaces `/.agents/` in its own `.gitignore` with those two lines.

## 1.0.0-beta.20

### Patch Changes

- d54dd59: Keep development restart input open when a background or Agent-run process receives stdin EOF, so configuration and dependency changes can still restart the server. Preserve the supervisor worker input across background starts and dotenv restarts.

## 1.0.0-beta.19

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/cli-envelope@0.1.0-beta.1
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/dev-config@0.1.0-beta.22
  - @nocobase/logging@0.1.0-beta.7
  - @nocobase/secrets@0.1.0-beta.1

## 1.0.0-beta.18

### Minor Changes

- 459c33f: `nocobase cli build --universal` packs the application's CLI, or with `--runner` the runner, into one platform-independent tarball, `<product>-v<version>-universal.tar.gz`, that carries no Node.js and runs on the machine's own Node.js 24 or newer; without `--targets` it is the only tarball packed. Its launcher runs on `NOCOBASE_NODE`, the installation's `<prefix>/node`, `node` on PATH, or the Node a previous standalone version of the installation still carries, so a runner's user service, whose PATH usually has no `node`, keeps starting.

  The agents plugin serves that tarball to every platform without a tarball of its own (one built for the platform still wins) and marks the answer with `universal: true` (`universal=true` with `format=env`); answers for platform tarballs are unchanged. For a universal tarball the install script checks that `node` is Node.js 24 or newer before downloading, stops with how to install it otherwise, and links `<prefix>/node` to it; with `--runner` it prints a `corepack enable` hint when `pnpm` is missing. The "Add runtime" dialog says the host needs Node.js 24 or newer.

  An update of an installed CLI or runner to a version without a bundled Node (`applyUpdate` of `@nocobase/app-cli-client/install`) first leaves the Node it runs on in `<prefix>/node` (`pinNode`), copied when it is a Node an older version bundles, so a runner that updates itself from a standalone version keeps a Node after the old versions are removed.

### Patch Changes

- 17a183c: Respect the configured public origin during local development instead of overriding it with a loopback address. Explain rejected sign-in origins with actionable English and Chinese messages, and document verification of the browser-facing address and authentication request.
- 13620d9: The runner and an application's CLI can now be installed and updated from npm when the application serves no tarball of them and names the exact npm version instead (`agents.dist.npm`). The install script asks with `accept=npm`; for an npm answer it checks for Node.js 24 or newer and `npm` (or `NOCOBASE_NPM`), runs `npm install --prefix <prefix>/versions/<version> --no-save --no-audit --no-fund --omit=optional <package>@<version>` and writes a launcher at `versions/<version>/bin/<command>`, so `current`, the linked command and the runner's user service work as they do for a tarball, and links `<prefix>/node` to the Node.js it checked. The runner declares the `npm` feature and installs a heartbeat's `npmUpgrade` the same way between runs; `nocobase-runner update` and `<cli> update` follow either answer, and an installation moves between tarball and npm versions in both directions (`installNpmVersion`, `npmLauncherScript` and `UpdateTarget` in `@nocobase/app-cli-client/install`). An application that answers no npm form is handled exactly as before.

  `@nocobase/agent-runner` and `@nocobase/app-cli-client` now depend on exactly the `@nocobase/agent-protocol` they were built with, and `@nocobase/studio-cli` and `@nocobase/agent-runner` on exactly their `@nocobase/app-cli-client`, so a version installed from npm behaves as it was built.

  `nocobase skills sync` no longer reads Skills from a packaged application CLI (a dependency declaring `nocobase.cli`, such as `@nocobase/studio-cli`): its `skills/` is for that command's users. NocoBase Studio declares `@nocobase/studio-cli`, so its build pins `nb-studio` to the version it was built with, and its CLI documentation and home-page agent prompt say that `nb-studio` needs Node.js 24 or newer with npm. The application development Skill documents `nocobase cli build --universal`.

## 1.0.0-beta.17

### Patch Changes

- c796cb9: Remove the AI employee packages from the repository

  `@nocobase/app-plugin-ai-employee`, `@nocobase/ai-employee` and `@nocobase/app-plugin-ai-employee-example` were already deprecated and no template installed them; they are now deleted and will not be released again. The Default and Examples templates drop `@nocobase/ai-employee-avatars`, which only the plugin's avatars used.

  Generated plugins' `AGENTS.md` and the copies shipped with existing plugins no longer list `@nocobase/ai-employee` among the identity-sensitive packages. The HTTP API references in the application development Skill use other plugins for their examples, and the upgrade Skill tells an application that still depends on the removed packages to review their usage before removing them, because the runtime will move past what their peer ranges accept.

  `pnpm build` no longer copies `ai/skills` into `dist/ai/skills`. The AI employee plugin was the only reader of that directory; an application that keeps Skills there for another purpose has to copy them itself, for example from a build hook.

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- 98e79a5: Remove the Workflow plugin from the repository

  `@nocobase/app-plugin-workflow` was already disabled in every template; it is now deleted and will not be released again. Record lifecycles built with `@nocobase/lifecycle` take its place for business processes, and the Workflow pages of the documentation now describe them.

  Breaking for the Default and Examples templates: they no longer depend on `@nocobase/app-plugin-workflow` and drop `server/config/workflow.ts`, the `workflows` directory in `files`, and the TypeScript and ESLint settings for workflow packages. The Examples template also drops its flow examples: its `workflows` directory, the quotation review task API under `/api/quotationReviewTasks`, the waiting-task pages under `/workflow/waiting-tasks`, and the two schedules that ran the analytics report and the scheduled test flow. A new migration, `202610100001_drop_review_tasks_and_daily_reports`, drops the `quotationReviewTasks` and `exampleDailyReports` tables nothing uses any more. Workflow rows an existing database already holds stay where they are, since no remaining plugin owns them. An application that still uses the plugin keeps its dependency on the last published version, whose peer ranges will stop accepting the runtime as it moves on.

  The scheduler no longer describes a `workflow` target or ships labels for it; every schedule points at a target the application or a plugin registers with `registerTarget()`, and an unlabelled target type or reason is shown as it is. The application development, deployment and upgrade Skills no longer route approvals to the plugin, describe its wait node, its Artifacts after a production build or its pages, and their examples use other plugins. The command help of `@nocobase/app-cli`, the i18n Skill, and the plugin scaffold's guidance use other plugins as examples too.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
  - @nocobase/dev-config@0.1.0-beta.21
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/db@1.0.0-beta.18

## 1.0.0-beta.16

### Patch Changes

- 9235602: Let a Codex run write the `.agents` directory of each of its working trees. Codex's `workspaceWrite` sandbox keeps `.agents` read-only inside every writable root as its own skills root, so an application's `pnpm install` failed with `SKILLS_SYNC_FAILED` when its `skills sync` wrote `.agents/skills`. The runner now creates `.agents` in every working directory and every checked-out submodule before Codex starts, and opens each as a writable root; `~/.agents` and anything outside the run's working directories stay closed.

  Open `.agents` only when its real path is exactly the canonical working tree's `.agents` directory. Links to other paths, including protected siblings or the working tree root, dangling links and non-directory paths are left intact and skipped without stopping the run. Use checked-out submodules' complete paths, including spaces and recursively nested submodules.

  `nocobase skills sync` no longer rewrites a skill whose synchronized copy already matches its source byte for byte, nor a `.claude/skills` link that already points at it, nor an unchanged `.agents/.skills-sync.json`. A sync with nothing new writes nothing.

## 1.0.0-beta.15

### Patch Changes

- a6758ec: Point published package repository metadata to nocobase/nocobase while preserving each package's monorepo directory.
- Updated dependencies [487921c]
- Updated dependencies [a6758ec]
  - @nocobase/app-server@2.0.0-beta.2
  - @nocobase/dev-config@0.1.0-beta.20
  - @nocobase/db@1.0.0-beta.18

## 1.0.0-beta.14

### Minor Changes

- 37c8d20: Add `nocobase cli build` and `nocobase cli link` for an application's own command line. An application declares it under `nocobase.cli` in its `package.json` (`bin`, `displayName`, `stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService`, `runCredentialsFile`, `exampleServer`, `auth`, `manifestPath`, `skills`, `version`; templates declare none) and depends on `@nocobase/app-cli-client`. `cli link` makes it a command in `node_modules/.bin` (or `--bin-dir`) that runs from the installed client. `cli build` packs it into standalone tarballs per platform (`darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`; `--targets`) that bundle Node.js (downloaded from nodejs.org and checked, or `--host-node`) and the skills `nocobase.cli.skills` names, and `cli build --runner` packs `nocobase-runner` from `@nocobase/agent-runner`; each product goes in `<out>/<channel>/<product>/` with a `manifest.json` of every file's SHA-256 and size (`--out`, `storage/runners/dist` by default), which `@nocobase/app-plugin-agents` serves. `@nocobase/app-cli-client` adds `runAppCliPackage`, `appCliConfigOf` and `readAppCliPackage`, which run a packaged CLI from the `nocobase.cli` in its own `package.json`.
- 37c8d20: Add `nocobase secrets status` and `nocobase secrets rotate`. `status` reports, for every secrets store the application's plugins register, how many sealed values it holds under each key version of `secrets.keys` and how many need resealing. `rotate` reseals every value not sealed with the current key, in batches (`--batch-size`), rewriting a value only if it is unchanged since it was read, so it can run beside the application and finishes an interrupted run when repeated; `--dry-run` counts and writes nothing. Both answer `--json` with the standard envelope, and fail with `SECRETS_NOT_CONFIGURED`, `SECRETS_UNAVAILABLE` or `SECRETS_RESEAL_FAILED`.

  `config init` now generates the first secrets key (`secrets.keys`, version 1) instead of `auth.secret` and `session.secret`, which it still fills when an older `config.example.yml` carries them live, and reports `SECRETS_KEYS` when the environment overrides it. `config check` reports a missing `secrets.keys` as the error `secrets-missing` in place of a missing `auth.secret`, still rejects `auth.secret` and `session.secret` left at the placeholder, and warns about a per-process session key only when neither `secrets.keys` nor `session.secret` is set. `pnpm dev` accepts `SECRETS_KEYS` in the environment as configuration.

- 37c8d20: Describe every environment variable an application reads, and write the description into the build. An environment mapping now carries optional metadata — `description`, `secret`, `required`, `generate` (`secret`, `secretKeys` or `password`) and `firstStartOnly` — given as the second argument of `envString`, `envInteger` and `envBoolean` (the third of `envStrings`), and the helpers record the value's `type`. `@nocobase/config` also exports `isSecretPath`, which tells a secret path by its last word. Metadata changes nothing about how a variable is read.

  `AppConfig.environmentVariableMappings()` in `@nocobase/app-server` returns each variable's full mapping with its absolute path, `{ AUTH_SECRET: { path: 'auth.secret', type: 'string', … } }`; `sectionEnvironmentVariables()` still returns the paths alone. `@nocobase/app-server/config` adds `buildVariablesManifest`, `requiredOf`, `isExamplePlaceholder` and `KNOWN_EXAMPLE_PLACEHOLDERS`: a variable is required unless the code defaults or `config.example.yml` give its path a real value — `admin123` and `replace-with-a-unique-secret` count as none — it can be generated, or `required: false` says so. `@nocobase/app-server/database` adds `connectionEnvironment(connection, prefix = 'DB')`, which maps `<prefix>_DIALECT`, `_HOST`, `_PORT`, `_DATABASE`, `_USERNAME`, `_PASSWORD`, `_SSL` and `_FILENAME` onto a connection, and `defineAppDatabaseConfig` takes a second argument, `{ env, validate }`, to declare them. `AppIdentityConfig` gains `sampleData`. `SECRETS_KEYS`, `API_BODY_LIMIT` and `API_TIMEOUT` carry their metadata, and `AUTH_SECRET` from `@nocobase/app-plugin-authentication` is a secret a deployment may generate.

  `@nocobase/app-plugin-users` exports `defineUsersConfig` and `USERS_ENVIRONMENT` from `@nocobase/app-plugin-users/server/config`, mapping `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` onto `users.initialAdmin`, read only on the first start; `UsersConfig` declares `initialAdmin`.

  `@nocobase/app-cli` adds `pnpm nocobase config variables [--out <file>]`, which prints the manifest — every variable with its path, description, whether it is a secret, required, generated or read only on the first start — and `pnpm build` writes it to `dist/variables.json` before generating the server package; a failure fails the build. `config env` marks each variable as a secret or required, and its `--json` entries gain `secret` and `required`.

  The templates declare `DB_*` for the main connection in `server/config/database.ts`, `INITIAL_ADMIN_*` in `server/config/users.ts` (new in Default and Examples; Hub switches to `defineUsersConfig`), `APP_SAMPLE_DATA` for `app.sampleData`, and a description on every variable they map. `config.example.yml` no longer shows `${NAME}`, which was never expanded. Nothing changes for an application that sets none of the new variables: `users.initialAdmin` keeps its example values and `config init` is unchanged. To adopt this in an existing application, copy `server/config/database.ts`, `server/config/users.ts` (and its entry in `server/config/index.ts`), `app.ts` and the `env` declarations of the other section files from the new template version.

- 37c8d20: Load sample data only when an installation asks for it. A seed declared with `defineSeed({ name, sample: true, run })` runs only when the Seeder is created with `sample: { enabled: true }`; otherwise it is recorded as skipped and never runs on its own. `Seeder` gains `runSamples()`, which runs the sample seeds recorded as skipped, and `record(entry)`, which records an entry no seed file describes. The seed history table gains a nullable `status` column (`executed` or `skipped`), added by the library the next time a run ensures the table; existing rows read as executed. `SeedHistoryRecord` carries `status` and `SeedRunResult` carries `skippedSamples`.

  `@nocobase/app-server` enables sample seeds when a run installs the connection — it held no migration or seed history before the run, or a fresh run rebuilt it — and `app.sampleData` is set (`APP_SAMPLE_DATA=true`); the seeds entry of a run reports `freshInstall` and `skippedSamples`. `@nocobase/app-server/sample-data` adds `sampleDataToken`, on which a plugin registers sample data that has to go through services: the application builds it once every provider is ready, under the same condition, and records it in the default connection's seed history as `sample-data:<name>`. The database task operation `sample` runs the skipped sample seeds.

  `@nocobase/app-cli` adds `pnpm nocobase db sample`, which runs every sample seed recorded as skipped, then starts the application without serving it and builds the registered sample data that is skipped or not recorded. A deployment refuses it.

### Patch Changes

- 37c8d20: `pnpm build --target` retargets platform packages published under the bare platform and architecture (`sqlite-vec-linux-x64`, `sqlite-vec-windows-x64`) as well as the napi-rs names, and removes a platform package whose set publishes no build for the target, as an install there would, instead of failing the build.
- 3883eec: `pnpm build` keeps the application's `displayName` in `dist/package.json`, so a deployed application shows its own name instead of the template's default.
- 37c8d20: Stop `pnpm build --target` from failing on a native package whose build `allowBuilds` skips, such as `cpu-features`. Such a package is now classified by the binaries it ships: bundled prebuilds like `better-sqlite3`'s are still trimmed to the target's, and one that ships none is left as installed.
- 37c8d20: Find an application's workspace packages from the `packages` globs of the nearest `pnpm-workspace.yaml`, with its `!` exclusions applied, instead of assuming the application sits at `packages/<group>/<app>`. An application at the repository root now builds with its unpublished workspace plugins vendored into `dist/`, watches them in `pnpm dev`, and can be selected with `--app` together with `--workspace-root`. Without a `pnpm-workspace.yaml` that declares `packages`, such as a generated application's own, the directory layout is scanned as before.
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [6993158]
- Updated dependencies [a6796d9]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [9e48147]
  - @nocobase/secrets@0.1.0-beta.0
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/dev-config@0.1.0-beta.18

## 1.0.0-beta.13

### Patch Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.
- Updated dependencies [e123790]
  - @nocobase/app-server@2.0.0-beta.0

## 1.0.0-beta.12

### Minor Changes

- e44f49c: `defineCliPlugin` accepts `topics`, a one-line description for each topic nested under the plugin's own, keyed like a command name without its last part: `topics: { remote: '…' }` describes the topic holding `remote:add` and `remote:list`. `--help` and `pnpm nocobase commands` show it for the nested topic instead of one of its commands' summaries, and only where a command under it is registered, so a deployment without the development commands lists no empty topic. A described topic with no command under it, or with an empty description, is rejected. `@nocobase/hub-cli` describes its `hub remote` and `hub auth` topics.

### Patch Changes

- 463a7a8: `bindAppCommand()` from `@nocobase/app-cli/testing` accepts `configPath`, the configuration file the application loads instead of its default, handed over the way `APP_CONFIG_FILE` is. A command's test can point the application at a configuration of its own, such as one naming a test database.
- 463a7a8: The database tests of `@nocobase/app-server`, `@nocobase/app-cli` and the examples template take their databases from `@nocobase/db-testing` instead of configuring SQLite files or in-memory databases, so they run on the dialect `NOCOBASE_TEST_DB_DIALECT` selects and on SQLite otherwise. Cases whose subject is SQLite itself, such as preparing SQLite storage or the examples template's SQLite stand-in for an external CRM, move to files marked `db-test-portability: sqlite-only`. Each package adds `@nocobase/db-testing` as a development dependency, and applications generated from the examples template get it with the tests they ship. Nothing any of these packages runs in production changes.
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [463a7a8]
- Updated dependencies [21d274c]
- Updated dependencies [7f9450e]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [be0fbbd]
- Updated dependencies [299b35a]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [0b933b3]
- Updated dependencies [21d274c]
  - @nocobase/app-server@1.0.0-beta.33
  - @nocobase/db@1.0.0-beta.17
  - @nocobase/dev-config@0.1.0-beta.17

## 1.0.0-beta.11

### Patch Changes

- 3117923: Stop running the `better-sqlite3` install script in generated applications and deployment output. The driver ships prebuilt binaries for Linux (glibc and musl), macOS and Windows on x64 and arm64, so its `node-gyp rebuild` compiled nothing on those platforms, yet it failed the whole install on a machine without `make`, such as a slim Node.js container. `allowBuilds` now records it as `false`. After installing, `create-app` no longer runs `pnpm rebuild` when the driver fails to load, because that rebuild skips a package whose build is skipped; it reports the platform instead, with how to compile the driver there.
- Updated dependencies [9291dbb]
- Updated dependencies [e77641b]
  - @nocobase/app-server@1.0.0-beta.32
  - @nocobase/dev-config@0.1.0-beta.16
  - @nocobase/db@1.0.0-beta.16

## 1.0.0-beta.10

### Patch Changes

- 64cf25a: Follow `ai.llmServices` becoming a map keyed by service name, with `${NAME}` no longer expanded

  `config check` now reports a `${NAME}` under `ai.llmServices` and `ai.mcpServers` as literal text, as it already did for every other section, since the AI employee plugin no longer expands one. The application development Skill no longer names the AI sections as an exception.

  The templates default `ai.llmServices` to an empty map and declare `server/config/ai.ts` with the AI employee plugin's `defineAIConfig`, so `config check` validates the section and warns about a service with no key, and with an empty `env` for an application's own mappings. The commented AI example in `config.example.yml` shows the map form without a key, says how to set one with `pnpm nocobase config set --from-env`, and no longer claims that a change applies without a restart: a standalone server reads the file when it starts, and `pnpm dev` restarts on its own.

- aeff80a: Exclude the optional `msgpackr-extract` native accelerator from generated applications and deployment output using pnpm's `ignoredOptionalDependencies` setting. BullMQ continues to use msgpackr's JavaScript implementation without installing the accelerator or its platform binary packages.
- Updated dependencies [aeff80a]
  - @nocobase/app-server@1.0.0-beta.30

## 1.0.0-beta.9

### Major Changes

- 84cc7d2: `release upload` and `release deploy` leave `@nocobase/app-cli` for the new `@nocobase/hub-cli` package as `hub upload` and `hub deploy`, and the `nocobase.cli.publishing` flag that registered them is removed. An application gets the commands by depending on `@nocobase/hub-cli`; the Default template declares it in `devDependencies`. `hub deploy` uploads `storage/exports/dist.tar.gz` and deploys it, as `release upload --deploy` did, and with `--release-id` deploys a Release already on the Hub, as `release deploy` did. `hub upload` only uploads and takes no `--deploy`, `--wait` or `--config`. The other flags, the `HUB_*` variables and the exit codes are unchanged; under `--json`, `command` names the new commands, and an unexpected upload failure is `UPLOAD_FAILED` where it was `PUBLISH_FAILED`. The client that `@nocobase/app-cli/hub-publishing` exported is now the `@nocobase/hub-cli` package root, and the Hub's `NO_DEPLOYMENT` and configuration-conflict messages name `hub deploy --release-id`.

  A direct `@nocobase/` dependency whose `package.json` names a CLI entry in `nocobase.cli.entry` now contributes that entry's `defineCliPlugin` commands without an entry in `cli/plugins.ts`, and a package that is not an application plugin takes its topic from its name without the `-cli` suffix. The runner imports such a package only for a command under its topic, for help on the whole tree and for `commands`; a package the application requires but nobody installed is reported as `PACKAGE_NOT_INSTALLED` with `pnpm install` as the suggestion. `AppLocation` no longer has `publishing`. `@nocobase/hub-cli` ships a `nocobase-hub-cli` Skill, and the `nocobase-app-upgrade` Skill's edge cases list the steps for an existing application.

### Patch Changes

- 9f75a27: The `--json` envelope and its types — `CommandSuccessJson`, `CommandFailureJson`, `CommandJson`, `CommandErrorJson`, `CommandSuggestion` and `COMMAND_JSON_SCHEMA_VERSION` — now come from the new `@nocobase/cli-envelope` dependency and are re-exported unchanged, so a command author still imports them from this package. `bin/run.js` runs that package's Node.js guard: under `--json` an unsupported Node.js now prints the failure document with `NODE_UNSUPPORTED` on stdout instead of only text on stderr, and the text names the tool as `[nocobase]` as before. `nocobase build` vendors a workspace package into `dist/vendor` by copying every path its `files` field names, not `dist` alone, so a published file kept beside `dist` — `@nocobase/cli-envelope`'s `node-guard.js`, reached through its `./node-guard` export — is present in a deployment rather than a dangling export.
- Updated dependencies [9f75a27]
  - @nocobase/cli-envelope@0.1.0-beta.0

## 1.0.0-beta.8

### Major Changes

- 46ce11f: A build is no longer tied to a mount path. `createAppViteConfig` builds with a relative base, and the application server rewrites the relative URLs in `index.html` — the `./assets/` chunks and every `public/` file the page references — to the path it is mounted at, so one `dist/` runs at any `APP_BASE_PATH`. The development server still needs an absolute base and refuses to start without `APP_BASE_PATH`, which `pnpm dev` always passes; `DEFAULT_APP_BASE_PATH` in `@nocobase/app-server/support` is the `/main` it falls back to. In proxy mode, `createDevClientConfigPlugin` from `@nocobase/app-cli/dev/proxy` renders the remote application's client configuration into the local page, and says which status or redirect it met when the remote does not serve one.

  `pnpm build` records `nocobase.relocatable: true` in `dist/package.json` in place of `nocobase.basePath`, and no longer copies `APP_BASE_PATH` into `dist/.env`. app-installer chooses the mount path with `install --base-path` and keeps it in `app.env`, and a Hub archive keeps `/hub` unless the flag says otherwise; an archive from an earlier build runs only at the path it records, and `install`, `upgrade` and `rollback` refuse it elsewhere with `BASE_PATH_MISMATCH`. The Hub refuses such an archive unless it was built for `/<appId>`. The template Dockerfiles no longer take `APP_BASE_PATH` as a build argument: the image defaults to `/main`, `/hub` for the Hub, and `docker run -e APP_BASE_PATH` moves it.

### Patch Changes

- Updated dependencies [46ce11f]
- Updated dependencies [46ce11f]
- Updated dependencies [46ce11f]
  - @nocobase/app-server@1.0.0-beta.29
  - @nocobase/dev-config@0.1.0-beta.14
  - @nocobase/db@1.0.0-beta.16

## 1.0.0-beta.7

### Minor Changes

- a4ee8aa: `pnpm build` records the base path compiled into the client and when the build started in `dist/package.json`, as `nocobase.basePath` and `nocobase.builtAt`, beside `nocobase.buildTarget`. An installer reads them to mount the application where its client expects to be served and to tell two builds of the same version apart.

### Patch Changes

- Updated dependencies [a4ee8aa]
  - @nocobase/app-server@1.0.0-beta.28

## 1.0.0-beta.6

### Major Changes

- ec92b20: Commands are written against `AppCommand`, exported from the package root, which replaces the `./plugins` entry. `defineCliPlugin`, `defineCliPlugins` and the hook types move to the root too: import them from `@nocobase/app-cli`.

  - `this.rootDir` is the application root the runner located, and `this.withApp(async ({ app, env }) => …)` creates the application, runs the callback, and always shuts it down and destroys its runtime, including a half-built one a failing `createApp` left behind. The application is created, not started. A failure to shut down afterwards is a warning: it never turns work that succeeded into a failure, or replaces the failure the work ended in.
  - `appPath({ description, default })` declares a path flag whose value arrives absolute: a typed value resolves from the current directory, and the default from the application root.
  - `run()` returns the command's result and throws `CommandError` (`code`, `suggestions`, `details`, `exit`) on failure. `--json` comes from `AppCommand`, and every command prints the same envelope: `{ schemaVersion: 1, ok, command, status, result | error, warnings }`, where `status` is `success`, `success-noop`, `partial-success` or `failure`. `NOCOBASE_CONTENT_TYPE=json` enables it for every command.
  - **Breaking for anything that parses `--json`.** Fields commands printed at the top level are now under `result`; failures carry `error.code`, `error.suggestions` (`{ message, run? }`) and `error.details`; `operation` is replaced by `command` (`release upload`, not `release:upload`). `config init`'s `unchanged` is `success-noop`, and a failed `config check` lists its findings in `error.details.findings`. Every `--dry-run` answers `success-noop` — `plugin register --dry-run` for an uninstalled plugin with `result.state: "requires-installation"` — and so does a `db` command that found nothing to do. `release upload` and `release deploy` report a bad argument as `INVALID_USAGE`, like every other command, instead of `INVALID_ARGUMENTS`. Exit codes are unchanged, except that invalid usage now exits 2 consistently.
  - `this.exit()` and `this.logJson()` are refused in an `AppCommand`, and warnings go to `warnings` under `--json` instead of being dropped. An oclif error a command raises itself, such as `this.error()`, reports `COMMAND_FAILED` rather than invalid usage.
  - A suggestion's `run`, and `config init`'s `nextCommands`, name the command line the way it runs where the command ran: `pnpm nocobase` in a source checkout, `node <dist>/cli/index.js` by absolute path in a built `dist/`, which has no pnpm. `this.cliCommand(args)` gives an `AppCommand` the same for its own suggestions. A failure outside any command — an unknown command, a broken plugin entry — still answers `--json` with one document.
  - The runner closes a runtime a command left open and names the command on stderr. What an application logs while a command runs goes to stderr, so stdout carries only the command's output, and `this.logToStderr()` keeps writing progress to stderr under `--json` instead of going silent.
  - A `CommandError`'s `cause` is no longer printed under "Caused by"; `NOCOBASE_CLI_DEBUG=1` prints the error chain behind any command's failure, with stacks, redacted the way log files are, from a source checkout or a built `dist/`. `release upload` and `release deploy` use it instead of printing their own causes.
  - `@nocobase/app-cli/testing` exports `bindAppCommand(Command, { rootDir, loadRuntime?, createApp?, id? })` and `runAppCommand(Bound, argv)` for testing commands without the runner.
  - `db apply`, `db rollback`, `db redo` and `db reset` take `--dry-run`, which returns the plan in `result.plan` without changing anything (`db repair --dry-run` gains the same `plan` and now answers `success-noop`). A refusal without `--force` outside a terminal carries that plan in `error.details.plan` and suggests the `--force` and `--dry-run` forms, and a held task lock fails with `DATABASE_LOCKED`, naming the holder and whether unlocking needs `--force`. Help examples lead with `--dry-run` rather than `--force`.
  - `release upload` and `release deploy` report progress on stderr: the upload starting, and each change of deployment status while `--wait` waits.

- 02d5402: `@nocobase/app-cli` is now the whole application command line: it provides the `nocobase` bin and absorbs `@nocobase/nb3-cli` (command assembly, the plugin contract, plugin and Skill management) and `@nocobase/app-tools` (`dev`, `build`, `start`, `server-deps`). Neither of those two packages is published any more, and there is no compatibility period.

  - **Commands.** Standard commands leave the `app` topic: `nocobase db apply`, `nocobase config init`, `nocobase collections generate`. `app db doctor` is now `collections doctor`, `app i18n:check` is now `locales check`, and `app upload`/`app deploy` are `release upload`/`release deploy`, registered only when `package.json` sets `nocobase.cli.publishing: true`. New commands `dev`, `build`, `start`, `dist retarget` and `dist check` replace the application's `scripts/*.mjs`. `plugin skills sync` and `plugin cli-hooks` are removed; use `skills sync`. `app` now holds only an application's own commands.
  - **Discovery.** Commands are found by path: an application's `cli/commands/orders/sync.ts` answers to `nocobase app orders sync`, with no index to maintain. The bin finds the application from the nearest `package.json` (`nocobase.templateKind` for a source checkout, `nocobase.buildTarget` for a built `dist/`), or from `NOCOBASE_APP_ROOT`; applications no longer have a `cli/index.ts`. A built-in command runs without importing the application's plugins.
  - **Plugins.** A plugin's topic is its package name without the scope and `app-plugin-` prefix, so the scheduler's commands move from `schedule` to `scheduler` and the CLI example's from `demo` to `cli-example`. `defineCliPlugin` accepts `devCommands`, which a built `dist/` leaves out; the workflow plugin's `check` and `build` are development commands. Plugins declare `@nocobase/app-cli` as their peer instead of `@nocobase/nb3-cli`.
  - **Deployment.** `nocobase build` writes `dist/cli/index.js`, so `node dist/cli/index.js db apply` runs from any directory without pnpm; `dist/package.json` keeps only the `start` and `nocobase` scripts. The `migrate` and `seed` scripts it used to generate pointed at commands that no longer existed and are gone. Development tooling (`typescript`, `tsx`, `vite`, `prettier`, `tar`, `@nocobase/dev-config`) is an optional peer, so a deployment installs none of it.
  - **Templates.** Scripts are reduced to `postinstall`, `dev`, `build`, `start` and the quality checks; every other command is `pnpm nocobase <topic> <command>`. `scripts/`, `cli/index.ts` and `cli/commands/index.ts` are removed.

  Upgrading an existing application requires moving to the new layout in one step: see "Shared application scripts and commands" in the `nocobase-app-upgrade` Skill (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) for the full procedure. Messages that named `nocobase app db repair` and similar commands now name the new ids.

- ae43f41: Tidy the `release upload` and `release deploy` commands and make `--json` output consistent across the CLI.

  - The JSON document's `operation` is now `release:upload` or `release:deploy`, matching the command id, instead of `app.upload` or `app.deploy`. Scripts that match on the old values need updating.
  - `release upload` and `release deploy` are no longer registered in a built `dist/`. They publish the archive `nocobase build --tar` writes beside the sources, so run them in the source checkout or in CI.
  - A path given to `--file` or `--config` now resolves from the current directory rather than from the App root. Without `--file`, upload still reads `storage/exports/dist.tar.gz` in the App root.
  - An argument error names the flag that is missing, invalid or unknown, such as `Missing required flag --release-id.`, and still never repeats a value. A failure with no known cause suggests `NOCOBASE_CLI_DEBUG=1`, which prints that cause to stderr.
  - Both commands have a description and examples in `--help`, and `--hub` is described the same way on both.
  - `plugin register`, `plugin unregister`, `plugin update`, `plugin inspect`, `package remove` and `skills sync` print a `--json` failure on stdout, as a success already was and as every other command already did. A caller reads one stream and checks the exit code.
  - The Hub publishing guidance moves from the `nocobase-app-development` Skill to `nocobase-deployment`, the CLI reference describes the stdout-only `--json` contract and path resolution, and the Hub API key Skill states the new path rule.

### Minor Changes

- ec92b20: `nocobase commands` lists every command registered where it runs — the built-in ones, the application's `app` commands and each registered plugin's — and `--json` returns them as data for agents and scripts: `{ commands, topics }`, each command with its `id` (`db apply`), `summary`, `description`, `source` (`builtin`, `app` or `plugin`, with the plugin's `package`), `developmentOnly`, whether it takes `--json`, `--dry-run` and `--force`, its `args`, its `flags` (`name`, `char`, `type`, `description`, `required`, `multiple`, a static `default` — with `defaultRelativeTo: "application-root"` when it is an `appPath()` default — and `options`) and its rendered `examples`. In a built `dist/` it lists no development command.

  Invalid usage answers with what was probably meant. A nonexistent flag suggests the closest flags (`Did you mean --connection?`) and the command's `--help`; an unknown command suggests the closest command ids with the command to run each, or the help of the topic a single misspelled word was meant to be, and `pnpm nocobase commands --json`. The message names the command's own flags, arguments and allowed values and never repeats a value that was typed, since a mistyped command line can leave a secret anywhere in oclif's wording; it no longer ends with oclif's "See more help with --help". A value a flag's parser rejects is reported as `INVALID_USAGE` with exit code 2 instead of `UNEXPECTED`, and every usage failure keeps exit code 2. Without `--json` the suggestions print under "Try this:". With `NOCOBASE_CLI_DEBUG` set, a failure's diagnostics print once, and oclif's own raw stack no longer replaces the message and its suggestions.

  The application Skills point agents at `pnpm nocobase commands --json` for the whole command tree.

  Piping a command's output into a reader that stops early, such as `| head`, no longer ends the run with exit code 13 and an "unsettled top-level await" warning: the runner stops waiting for stdout once the reader has closed it.

- 8c06293: The application templates no longer carry forwarding files in `cli/`: `cli/database-command.ts`, `cli/hub-publishing.ts`, `cli/commands/i18n-check.ts` and `cli/standard-commands.ts` are gone, and `cli/commands/index.ts` now calls `createAppCommands` itself. `@nocobase/app-cli` drops the `./database-command` and `./commands/i18n-check` subpaths that existed only for those files; `./hub-publishing` remains. An existing application generated from an earlier template re-exports those subpaths, so upgrading `@nocobase/app-cli` requires the same change there: delete `cli/database-command.ts` and `cli/commands/i18n-check.ts`, and move the `createAppCommands` call from `cli/standard-commands.ts` into `cli/commands/index.ts`. The helpers behind the two removed subpaths are no longer public.
- 05af1d4: Refresh the Collection cache when migrations change a schema

  `database/<connection>/collections/` went stale after every migration until someone ran `collections generate`. It is now refreshed where the schema changes:

  - `db apply`, `db redo`, `db rollback` and `db reset` regenerate it for each connection whose migrations they executed, rolled back or rebuilt. `--no-collections` skips it, and a built `dist/` never writes it. A failed refresh is a warning, not a failure: the migrations stay applied and the command still exits 0. With `--json`, the result gains a `collections` field listing each refresh; it is absent when nothing was refreshed.
  - `pnpm dev` does the same after the startup migrations of the application it started. `nocobase dev` names that application's root in `NOCOBASE_COLLECTIONS_REFRESH`, which `DatabaseProvider` compares against its own root, so a Hub's in-process applications and production never write the cache.
  - `refreshAppCollectionsArtifact()` in `@nocobase/app-server/database` is the shared implementation: given a database run's result, it regenerates the cache of every connection whose schema changed.

  Seeds and `db repair` or `db unlock` do not trigger a refresh. After editing an external connection's `metadata/`, or when another system changes its schema, run `collections generate` yourself.

- 4adcf24: Keep hand-written Collection metadata apart from the generated `collections/` cache

  `database/<connection>/collections/` used to hold two opposite things: a generated snapshot for a managed connection, and, for an external connection, `metadata.json` files that were the hand-written metadata source. The two now live in separate directories, so a directory is either written by people or generated, never both.

  - `DirectoryCollectionMetadataStore` reads a directory of `<name>.json` files, each holding one Collection metadata document with no wrapper. It refuses a directory in the generated `<name>/metadata.json` layout and says how to move it.
  - An external connection with no configured `metadataStore` reads `database/<connection>/metadata/<name>.json`. A `metadataStore` string names a directory in that layout, and may not point at a generated `collections/` directory. An application that still keeps metadata at `database/<connection>/collections/<name>/metadata.json` fails at startup with the steps to move it, rather than silently resolving its Collections without metadata. `resolveAppMetadataDirectory()` is exported beside `resolveAppCollectionsDirectory()`.
  - `collections generate` treats `collections/` as a cache for every connection, external ones included: it writes all three files there and never touches `metadata/`. The `orphans` result field is gone; a hand-written document whose Collection the database no longer has is reported as `unusedMetadata` and left in place. `_manifest.json` now records `generated: true`.
  - `nocobase build` copies `database/<connection>/metadata/` into `dist` instead of the `metadata.json` files under `collections/`.
  - The templates and generated applications ignore `/database/*/collections/` with one line instead of naming each managed connection. The Examples template moves its external CRM metadata to `database/externalCrm/metadata/`.

  To upgrade an application with an external connection, write each `"document"` from `database/<connection>/collections/<name>/metadata.json` to `database/<connection>/metadata/<name>.json`, point any `metadataStore` string at the new directory, delete the old `collections/` directory and regenerate it. Replace the per-connection `collections/` lines in `.gitignore` with `/database/*/collections/`. The `nocobase-app-upgrade` Skill lists the steps.

### Patch Changes

- dbf5631: `plugin inspect --json` suggests commands that exist again: `pnpm nocobase plugin register <name>` and `pnpm nocobase skills sync --package <full package name>`, with the `--dir` or `--workspace-root`/`--app` that located the application, instead of the removed `pnpm plugin:register` and `pnpm skills:sync` scripts. Hints printed by `plugin register`, `package remove` and `skills sync` name the commands the same way.

  `@refinedev/cli` and `tsc-alias` are declared as optional peers. `nocobase build` runs both, and every template already provides them in `devDependencies`; an application that does not have them now sees that from the manifest instead of from a failed build.

- Updated dependencies [02d5402]
- Updated dependencies [05af1d4]
- Updated dependencies [4adcf24]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
  - @nocobase/app-server@1.0.0-beta.27
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/logging@0.1.0-beta.6
  - @nocobase/dev-config@0.1.0-beta.13

## 0.1.0-beta.5

### Minor Changes

- f6c3cd8: Let a configuration section declare validation and the fields the browser may read, and use it to hide sign-up when the server has disabled it.

  `defineAppConfig` in `@nocobase/app-server/config` now also takes an object, `{ defaults, validate, public }`, where `defaults` is an object or a function of the runtime; the function form keeps working unchanged. `validate` may be async and reports with `ctx.error(path, message, { fix })` and `ctx.warning(path, message)`. It runs when the application starts, where an error stops the start with every problem listed, on `AppConfig.reload()`, which refuses a configuration that breaks a rule and keeps the running one, and in `pnpm config:check`, which reports each problem with code `invalid`. `defineAppDatabaseConfig` now checks that `database.default` names a configured connection and that every connection sets a dialect. `checkConnections` moved from `@nocobase/app-cli` into `@nocobase/app-server/database`.

  `public` lists leaf fields, relative to the section, that are sent to the browser in a separate `public` block of the page's runtime configuration. The browser reads them with `config.public.get('<section>.<field>')` at the same path as on the server; `config.get` never returns them and, in development, throws when asked for one, and `config.public.get` warns with the published paths when asked for one that is not. Anything not listed is never sent, and an object, function or instance cannot be listed. `i18n.defaultLocale` is now always published this way; the client still falls back to `client.i18n.defaultLocale`. `pnpm config:check` lists the published values, and its `--json` result carries them under `public`.

  `@nocobase/app-plugin-authentication` adds `defineAuthConfig` for the `auth` section, which validates the `emailAndPassword` switches and publishes `emailAndPassword.enabled` and `emailAndPassword.disableSignUp`, and `useSignUpAvailable()` on the client. The templates declare `auth` with it, their `PasswordLoginForm` hides the sign-up link and `/register` redirects to `/login` while the server refuses sign-up. An existing application keeps working but must switch `server/config/auth.ts` to `defineAuthConfig({ defaults: { ... } })` for this to take effect; until then the plugin logs a warning at startup. Copy the updated `password-login-form.tsx` and `pages/auth/register.tsx` from the new template version to get the same behavior.

- d18e964: Declare environment variables on the configuration section they set, list them with `pnpm config:env`, and stop shipping environment variables nothing reads.

  `defineAppConfig` takes `env`, a map from variable to a mapping relative to the section, such as `{ APP_SERVER_PORT: envInteger('port') }`. The runtime loads these above the configuration file once the sections are known, and refuses one variable declared for two different fields. `defineAuthConfig` maps `AUTH_SECRET` itself, and the templates declare the rest in `server/config/session.ts`, `server.ts`, `app.ts`, `i18n.ts`, `snowflake.ts` and `spa.ts`. `server/environment.ts` is gone and `server/config.ts` loads only the configuration file. An existing application that keeps its own `server/environment.ts` still works, since a variable mapped twice to the same field is harmless; to move over, copy the `env` of each section file from the new template version and delete the mapping file.

  `pnpm config:env`, also in a built `dist/`, lists every variable the application reads — those its sections declare, with the configuration path each sets, and those the runtime reads itself, `APP_BASE_PATH`, `APP_CONFIG_FILE` and `NOCOBASE_STRICT_STARTUP` — and whether each is set, never its value. `--json` prints the same list. `RUNTIME_ENVIRONMENT_VARIABLES` in `@nocobase/app-server/config` names the runtime-read ones.

  `APP_NAME` is gone from the Hub's `.env.example` and from the `.env` that `create-app` writes for a Hub, which used to set it to the project directory's name: nothing read it, and an application's name follows from `APP_BASE_PATH`. The commented `API_CLIENT_*` lines are gone for the same reason. The Hub template gains a test that every variable `.env.example` names is one `config:env` lists. `pnpm build` no longer copies `DB_*`, `QUEUE_*`, `REDIS_*`, `SMTP_*`, `API_CLIENT_*` and the notification provider variables into `dist/.env`; nothing reads any of them.

### Patch Changes

- Updated dependencies [f6c3cd8]
- Updated dependencies [f3917b6]
- Updated dependencies [d18e964]
  - @nocobase/app-server@1.0.0-beta.26

## 0.1.0-beta.4

### Minor Changes

- 4e58fe3: Add `nocobase app config check` and `nocobase app config set`, run in an application as `pnpm config:check` and `pnpm config:set`, so a configuration is written by `config:init`, changed by `config:set` and verified by `config:check`.

  `config:check` loads the configuration through the application itself — its files, its environment and its code defaults — without starting it. A file that fails to parse, or a database driver that is not installed, fails here for the same reason it would fail a start. It then reports what loading alone does not show: a secret missing or still the placeholder, a `session.secret` that is regenerated at every start and so ends every session with the process, a top-level section nothing reads with the name that was probably meant, and a `${NAME}` written where it is not expanded and would be used as literal text. Databases other than SQLite are connected to, one connection each taken from the pool and handed back, without running SQL or migrating anything; `--connect` includes SQLite and `--no-connect` stays offline. Each finding carries the key and, where there is one, a command that fixes it, and the command exits non-zero on any error, or on any warning with `--strict`.

  `config:set` sets `key=value` assignments in the file the application reads, keeping its comments, and writes it once. A key under a section the application does not know is refused with the nearest known one, so a typo fails instead of being written where nothing reads it. With `--from-env` each value names an environment variable to read, so a secret stays out of the command line. After writing it loads the configuration again and reports any key an environment variable overrides.

  `config:init` now returns its `nextCommands` and, for a database other than SQLite, the `requiredSettings` still at a placeholder. On a terminal it asks for them, reading the password without echo, and tries the connection before writing. Run on an application that is already configured it leaves the file alone and reports `unchanged`, failing only when `--dialect` asks for a different database than the one configured.

  A built `dist/package.json` carries `config:check` and `config:set` scripts, and its `pnpm-workspace.yaml` sets `verifyDepsBeforeRun: false`, so running one of a deployment's own scripts never makes pnpm install first. `create-app` includes `pnpm config:check` in the `nextCommands` it returns.

  `AppConfig` gains `layers()`, which returns the code defaults and the values the application's own sources supply as separate read-only copies — the distinction a check needs to tell a known section from a misspelled one.

- 4e58fe3: Add `nocobase app config init`, which writes the configuration file an application starts from, and run it in an application with `pnpm config:init`.

  It generates `config.yml` from the application's `config.example.yml` so the example's comments reach the file people edit, fills in `auth.secret` and `session.secret`, and points `database.connections.main` at the selected dialect while leaving every other connection alone. The dialect defaults to the installed driver when there is exactly one, is asked for on a terminal when there are several, and must be given with `--dialect` in a script.

  The command installs nothing. Which dialects an application can run on is decided by the driver it depends on, so a missing one is reported with the `pnpm add` that supplies it — pinned to the range the installed `@nocobase/app-server` declares for that driver, because the newest release is not necessarily one the runtime was built against — rather than installed behind the user's back — in a deployment, where adding a driver to a built `dist` would be undone by the next build, it reports that the application has to be built again instead. Everything is validated before anything is written, so a run that reports a problem leaves the directory untouched and can simply be repeated once the driver is there.

  The three application templates now declare `@nocobase/db-sqlite`, the driver their own `server/config/database.ts` defaults to, so a new application can be configured and started without installing one first.

  `@nocobase/app-server` exports `OFFICIAL_DIALECTS` and `OfficialDialect` from `@nocobase/app-server/database`, so tooling that has to name the dialects reads the same list the runtime loads drivers from.

  The application development and deployment Skills describe the new step: how an application is configured, that the driver decides which dialects it can run on, and that a deployment writes its configuration with `pnpm config:init` inside `dist/`, from the `config.example.yml` the archive carries. The database Skill shipped with `@nocobase/db` now points at `pnpm config:init` rather than at a creation flag that no longer exists.

### Patch Changes

- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
  - @nocobase/app-server@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.15
  - @nocobase/nb3-cli@1.0.0-beta.11

## 0.1.0-beta.3

### Minor Changes

- 8f1ead4: Add `nocobase app db doctor`, which compares stored Collection metadata with the schema behind it and deletes the records whose table is gone.

  The physical schema and the Collection metadata are two records of what exists, and they can disagree: a table dropped outside a migration leaves its metadata record behind, and from then on resolving that Collection fails — including inside the migration that would recreate it, which is how the state becomes self-sustaining. Until now nothing reported it and nothing fixed it, so the only way out was deleting rows from `__nocobase_collection_metadata` by hand, which the documentation forbids for good reason.

  `ConnectionCollections.diagnose()` walks every metadata record, reports the ones whose physical table is missing as `COLLECTION_TABLE_MISSING`, and for the rest reports whatever resolving them reports. Only a missing table is marked `orphaned`, because deleting the record is then a complete fix; every other issue means the table is there and something in it no longer matches, which a migration has to reconcile.

  `db doctor` prints what disagrees per connection and exits non-zero while anything remains. `--fix` deletes the orphaned records and leaves the rest alone, `--connection` and `--all` select connections as they do elsewhere, and `--json` carries the result. The three templates gain a `db:doctor` script.

  `runAppCollectionsDoctor` is exported for hosts that run it themselves, and the connection selection the artifact generator already had is now shared rather than duplicated.

  The migrations reference also records why `onChecksumMismatch` defaults to `warn` and when to set `error` for a connection. The default was an implicit choice in the code, leaving a reader no way to judge whether to flip it: a checksum hashes the migration's file contents, so formatting the directory changes it and `error` would then stop the application from starting; startup runs migrations, so refusing to run turns drift into an outage on an upgrade where the compiled representation hashes differently. Nothing about the behaviour changes.

- a1a8690: Expire a task lock whose holder was killed, and add `nocobase app db unlock` to inspect and release one.

  A run that is hard-killed — SIGKILL, a stopped container, a lost machine — runs no cleanup, so its lock row survived it and every later run waited out the acquire timeout and then failed, until somebody deleted the row by hand. A holder now refreshes a `heartbeat_at` column every five seconds while it works, and a lock that has not been refreshed for thirty seconds is taken over by the next run, which then continues normally. The takeover is reported through `onStaleLock` and logged by the application, because it means a previous run did not shut down cleanly. A working run is never taken over: several missed beats are tolerated, so a slow database does not hand the lock to a second run.

  The lock table gains `heartbeat_at`, added in place when the table predates it. It cannot be a migration: the lock is what every migration runs inside.

  `db unlock` reports who holds each lock — the owner, when it was taken, and its last heartbeat — and releases the ones that have stopped beating. A lock that is still beating is reported rather than released; `--force` releases it anyway, which lets a second run start beside the first. It covers the migration and the seed lock together, takes `--connection` / `--all` / `--json` like the other database commands, and needs no migration or seed directory, since startup and plugins take the same locks. The three templates gain a `db:unlock` script.

  `Migrator` and `Seeder` gain `lock()`, which reads the lock without creating its table, and `unlock(options)`. `AppDatabaseTaskOperation` gains `'unlock'`, and a task result carries `lock`, `released` and `lockReason`. The exhausted-wait message now names the last heartbeat and points at `db unlock` rather than at deleting a row by hand.

### Patch Changes

- 77d34b6: Stop a dependency install from restarting the development server mid-way, refuse a second development server for one application root, and shorten the development shutdown budget so a restart is not force-killed.

  `package.json` was handed to the file watcher as an `--include`, so an install restarted the server on its first write and again on the later ones. The server came back against a half-installed `node_modules`, and a write arriving while it was still shutting down is where the watcher escalates SIGTERM to SIGKILL — which skips releasing the migration lock. The manifest, the lockfile and the package manager's install state are now watched here instead, and the restart waits for all of them to stay quiet, so one install produces one restart.

  A second `pnpm dev` for the same application root is refused, naming the first one's process id. Nothing else caught it: the port check advances to the next free port, and the duplicate then failed on the migration lock the first server holds, before it bound anything — an error that names neither cause nor remedy. `NOCOBASE_DEV_ALLOW_MULTIPLE=true` starts one anyway, a run that only proxies a remote backend does not take the lock, and a lock left by a killed run is taken over rather than reported.

  `APP_SHUTDOWN_TIMEOUT_MS` sets the total shutdown budget: the force exit lands on it and the HTTP drain a second earlier. `pnpm dev` supplies four seconds, inside the five the watcher waits before force-killing, so a development restart shuts down on its own and releases its locks. A deployment keeps the 30 second drain and 35 second force exit, which suit a load balancer. `resolveNodeShutdownTimeouts` is exported and `StandaloneServer` carries the resolved `shutdownOptions`.

  Checksum drift now names both ways out instead of one. `db repair` was the only suggestion, and it is the wrong one whenever the edit changed what the migration does: repair records that the source and the schema agree, so using it there makes an un-applied change look applied. The CLI and the startup log now point at `db repair` for an edit that left the schema identical and at `db redo` for one that did not.

- Updated dependencies [8f1ead4]
- Updated dependencies [77d34b6]
- Updated dependencies [ffafc2a]
- Updated dependencies [a1a8690]
  - @nocobase/db@1.0.0-beta.14
  - @nocobase/app-server@1.0.0-beta.24

## 0.1.0-beta.2

### Minor Changes

- fa01814: Report migration and seed checksum drift as a warning instead of failing, and add `nocobase app db repair` to realign the recorded history.

  An executed migration or seed whose source has since changed no longer stops the run. `latest()`, `rollback()` and `run()` return the drift in a new `warnings` field, the CLI prints it, `--json` carries it, and startup logs it through the application logger. Set `onChecksumMismatch: 'error'` on a connection's `migrations` or `seeds` configuration, or at the top level, to keep refusing to run. A history record whose migration is missing from the sources entirely still fails regardless of the policy.

  `pnpm db:repair` rewrites recorded checksums to match the current sources, covering both migrations and seeds in one command. It previews before writing, prompts for confirmation unless `--force` is passed, supports `--dry-run` for inspection in CI, and conditions every write on the checksum it read, so a history changed in between fails rather than being overwritten. It never deletes a history record, so a repair cannot make an executed task run again.

- fa01814: Add `db apply` and `db reset`, and retire `migrate --fresh`.

  `nocobase app db apply` (`pnpm db:apply`) runs migrations and seeds as one plan, in the order startup runs them: each connection is migrated, then seeded. Only pending tasks run, so repeating it is safe. `nocobase app db reset` (`pnpm db:reset`) drops every managed schema object first and reruns both from empty; it asks for confirmation and requires `--force` in CI or a non-interactive terminal.

  `migrate --fresh` is removed and now exits with a pointer to `db reset`. It rebuilt the schema without reseeding, so it left the seed history cleared and no seed executed — the default connection recovered on the next startup, and a connection with `autoRun: false` did not.

  The `migrate` and `seed` commands are removed along with their template scripts; `db apply` replaces both. Running one half on its own is not a separate command, because both halves apply only what is pending: on an already-migrated database `db apply` applies seeds alone, and the one case it does not cover — migrating ahead of a deployment without seeding — can be served by a flag later without breaking anything.

  `runAppDatabaseTasks` accepts several task kinds in one plan through its `kind` option, which is what makes a reset correct across both kinds: one plan means a connection's schema is rebuilt by its migrations task before its seeds run.

- 7bde7bd: Add `nocobase app db rollback` and `nocobase app db redo`, so a migration corrected before its branch is merged can be re-run without resetting the database.

  Editing an executed migration changes nothing on its own: it is recorded as executed, so `db apply` skips it and the database keeps the schema the old source produced. Until now the only way forward was `db reset`, which drops every managed table and every row with it, or editing the history table by hand — which the documentation forbids, and which splits the two records of what exists: dropping a table without its metadata record leaves the Collection unresolvable.

  `db rollback` runs `down()` for the latest migration batch, newest first, and deletes its history records. The batch is the unit the history records, so a batch that mixed application and plugin migrations rolls back as one, and the confirmation lists every migration with the package it belongs to before anything runs. It fails having run nothing when a migration in the batch is irreversible or has no `down()`. `db redo` is that followed by `db apply`. Both are destructive in the same way and confirm the same way: CI and non-interactive terminals require `--force`, `--connection` and `--all` select connections as they do elsewhere, and `--json` carries the result. Seeds are not re-run, so rows a seed inserted into a table the batch recreates are not restored.

  `Migrator.rollback()` accepts `{ dryRun: true }`, which is what the confirmation is built from: it takes the lock, resolves the batch, rejects an irreversible one, and reports what a run would undo without running any `down`. `MigrationRollbackResult` gains `records` — the batch's history records in rollback order, carrying each migration's package — and `dryRun`. `AppDatabaseTaskOperation` gains `'rollback'`, which applies to migrations alone: a plan including seeds is refused, because seeds have no inverse.

  The three templates gain `db:rollback` and `db:redo` scripts. The migrations reference now documents re-running a corrected migration, states what `db:repair` is and is not for — it records that the schema already matches, so using it on a change the database never received leaves the schema wrong and nothing recording that — and lists each internal table with the command that maintains it.

### Patch Changes

- ca3188e: Report a connection whose Collection artifacts have never been generated as one line instead of one per expected file.

  `collections generate --check` compares the database with `database/<connection>/collections/` and reports every expected file it cannot read as `missing`. When the directory does not exist at all — the state of any application that has not run the command yet — that is three lines per Collection plus the manifest, none of which says anything the first one did not: an application with 41 Collections printed 124 of them. The result now carries `directoryExists` in check mode so the two cases can be told apart, and the command prints the count and what to run instead of the list. `--json` still carries every difference.

- Updated dependencies [fa01814]
- Updated dependencies [ca3188e]
- Updated dependencies [38e5253]
- Updated dependencies [fa01814]
- Updated dependencies [7bde7bd]
- Updated dependencies [5380642]
- Updated dependencies [ea91af0]
- Updated dependencies [3187ace]
- Updated dependencies [5380642]
- Updated dependencies [c5f4438]
- Updated dependencies [3187ace]
- Updated dependencies [38e5253]
- Updated dependencies [38e5253]
  - @nocobase/db@1.0.0-beta.13
  - @nocobase/app-server@1.0.0-beta.23
  - @nocobase/nb3-cli@1.0.0-beta.11

## 0.1.0-beta.1

### Minor Changes

- 43592e9: Expose a read-only config.get() reader and service container to migration and seed callbacks. Inject application configuration snapshots for startup and CLI database tasks and document configuration and rollback semantics.

  Restrict application database task service access to the ID generator and reuse the templates’ application factory for CLI migrations and seeds. CLI tasks share the application database manager and dispose application and scope resources without booting providers or triggering autoRun.

  Simplify createAppCommands to one options object with lazy rootDir-based runtime and application discovery and optional factory overrides.

### Patch Changes

- Updated dependencies [43592e9]
  - @nocobase/db@1.0.0-beta.12
  - @nocobase/app-server@1.0.0-beta.22

## 0.0.2-beta.0

### Patch Changes

- 5e3c802: Extract shared application development and build tooling into app-tools and runtime CLI commands into app-cli. Keep template entry points and application composition local, preserve supported commands and development restart behavior, and document customization and upgrade boundaries.

  Remove the application client and server inspection commands, their development-only CLI registration, and related guidance.

- Updated dependencies [8124b03]
  - @nocobase/nb3-cli@1.0.0-beta.10

## 0.0.1

### Patch Changes

- Extract shared application tooling from the application templates.
