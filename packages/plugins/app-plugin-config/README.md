# NocoBase application configuration

Register `@nocobase/app-plugin-config/server` in your server plugin list to keep runtime configuration in the application's default database, let plugins change their own settings through `app.config.update()` and keep every instance in step. The Default template already registers it. The store is on by default (`config.store.type: database`) when the plugin is registered and the application has a default database connection; set `config.store.type: none`, or `APP_CONFIG_STORE=none`, to turn it off. The migrations create the store tables either way; apply pending migrations before starting an application that manages migrations separately.

## Changing settings

The plugin serves no route that changes an arbitrary setting. Apart from [Appearance](#appearance), a plugin serves its own settings routes, with its own permission, and calls `app.config.update()`, `app.config.toApiError()` and `app.config.requestRestart()` from them; see [settings routes](skills/nocobase-app-plugin-config/references/settings-routes.md). Writes and restart requests are audited with their paths, operations and revisions, never their values; a dry run is not audited.

The command line reaches the same store without a running server. By default, `nocobase config set` and `unset` use `--target auto`. Writable, unlocked paths go to the configured store. Other paths go to the deployment YAML, as do all paths when the store is off. Split mixed batches (`CONFIG_MIXED_TARGET`). Use `--target store` to require a store write or reset, and `--target file` to edit the deployment baseline explicitly.

Inspect the result with `config get --explain`, `config list --status customized` or `config status`. The CLI also supports `config store export|import|clear`. See the [configuration Skill](skills/nocobase-app-plugin-config/SKILL.md) for settings routes and recovery steps.

## Appearance

Register `@nocobase/app-plugin-config/client` with `config()` alongside authentication and authorization to add Appearance (`/settings/appearance`) to the Application & appearance category of System settings. It changes the application's name, logos, color scheme, theme, layout and default language through `GET` and `PATCH /api/config/appearance`. A role opens the page with the `settings.appearance` page grant, sees the settings with `read` on `config.appearance` and changes them with `manage`.

The route accepts its own fields only (`shared/settings.ts`), with the `revision` they were read at; `null` removes a stored value. What can be changed follows the application's `client` and `i18n` configuration declarations: a setting that is not writable, or that an environment variable sets, is shown read-only. A change reaches every page loaded afterwards. The default language does too when the application declares `i18n` with `apply: 'live'`, as the Default template does; with `restart` the page says that it waits for one. It applies to people who chose no language of their own, and never changes a personal choice. Replace the page with a `routeComponentOverrides` entry for `@nocobase/app-plugin-config:appearance`.

## Reading the configuration

Run `pnpm nocobase config list --json` from the application directory to see values, sources and store actions. Use `pnpm nocobase config get <path> --explain --json` to identify the winning layer and the revision to use for a change. The CLI masks secrets. Run `pnpm nocobase config status --json` for node revisions, pending restarts, errors and differences between instances. A CLI process loads its own configuration, so consult node status to check what running instances have applied.

## Several instances

Every committed write through `app.config.update()`, whoever calls it, records the instance's node row and, when the store changed, announces the new revision through the application's configuration notifier; the others reload when they receive it, and every instance also checks the store revision every `config.sync.pollIntervalMs` (30 seconds by default). The built-in `inProcess` notifier reaches only its own process, so `nocobase config status` warns when several instances are online with it. To apply changes at once across instances, register a notifier adapter that every instance reaches in a plugin's `register()` through `configNotifierRegistryToken` from `@nocobase/app-server/config`, with `sharing: 'shared'`, and select it with `config.notifier.adapter`. Each instance records itself in `configNodes` under `config.node.id` (`APP_CONFIG_NODE_ID`, generated when unset), sends a heartbeat every minute, counts as offline after three minutes without one, is deleted after a day, and removes its own row when it stops cleanly.

A Host or cluster plugin registers `restartOrchestratorToken` to restart instances for settings that need a restart.

## Secrets and downgrades

Sensitive values require the application's secrets keys and are included in secrets key rotation. A downgrade leaves stored values in the database; upgrading with the store enabled makes them eligible again.

A sealed value the configured keys cannot open, such as one restored from a database sealed with other keys, or plain text at a secret path, does not stop startup: its path falls back to the value below the store, the log records `CONFIG_STORE_UNSEALABLE` with the path and whether the key did not match, the data is damaged or the entry holds plain text at a path that must be sealed, and `config check` lists the path. Setting the path again or `config unset <path> --target store` replaces or removes the entry without opening it. Without any secrets keys, a store holding sealed values still refuses to load.

## Renamed and removed fields

A plugin that renames or removes a writable field moves the stored value in its own migration with `renameConfigStoreEntry(context, oldPath, newPath, { overwrite })` or `removeConfigStoreEntry(context, path)`, both exported from `@nocobase/app-plugin-config/server/migration` (and `@nocobase/app-plugin-config/server`). Import them from `server/migration` in a migration: it loads only the helpers, while `server` loads the whole plugin into every run of the migrator. They change the store tables directly, without configuration declarations, seal a moved secret again for its new path, keep a value already stored at the new path unless `overwrite` is set, and raise the store revision so every instance reloads. They lock the revision row before reading, in the same order as a store write, so a value a running instance saves during the migration is moved or refused with a revision conflict rather than deleted. Moving a sealed value needs the secrets keys that sealed it; otherwise the migration fails and leaves the entry in place. Run them in a migration that keeps its default transaction, so a failed rename leaves nothing half done. A plain value moved to a path that is now secret is ignored at startup with `CONFIG_STORE_UNSEALABLE` until it is set again.

A plugin that moves settings from its own table into the store copies them in a migration with `seedConfigStoreEntries(context, [{ path, value, updatedBy }], { overwrite })`. It keeps a value already stored at a path unless `overwrite` is set, answers `seeded`, `skipped` or `missing` (no store tables yet), and raises the store revision once under the same lock as the other helpers. Mark each secret entry with `secret: true` to seal its value with the application secrets keys and its full path. Use the migration transaction and let sealing errors abort it.
