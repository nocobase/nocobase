---
name: nocobase-app-plugin-config
description: Let a plugin change its own settings at runtime through app.config, enable or turn off the NocoBase database configuration store, diagnose node drift or unreadable secrets, and migrate writable paths. Excludes general configuration declarations, deployment management and UI implementation.
---

# Application configuration store

`@nocobase/app-plugin-config` provides the `database` store, node synchronization and migration helpers. It is a capability, not a settings product: a plugin whose settings should change at runtime serves its own routes and page, and calls `app.config.update()` from them. Follow [settings routes](references/settings-routes.md).

The plugin changes two sections itself, because no other plugin owns them: `client` and `i18n`, on one page, Appearance (`/settings/appearance`, `/api/config/appearance`), in the Application & appearance category of System settings. Grant a role the page (`settings.appearance`) with `read` on `config.appearance` and, to change the settings, `manage`. Do not build another page for these settings. Brand images (logos and the browser tab icon) are uploaded with `POST /api/config/appearance/assets` (`manage`, one PNG, JPEG, WebP, SVG or ICO of at most 2 MB, stored on the default disk) and served publicly from `GET /api/config/appearance/assets/<name>`; save the returned `url` as the setting's value. Uploaded images are never deleted, and the response's `uploadsEnabled` says whether the application can store one.

For other sections, use the owning plugin's settings page or run `pnpm nocobase config list --json` and `pnpm nocobase config get <path> --explain --json` locally. Declare sensitive fields as `secret`. Check running instances with `pnpm nocobase config status --json`.

Never read or write `configEntries`, `configMeta` or `configNodes` directly. Leave bootstrap settings and changes that require redeployment to the deployment owner. For `defineAppConfig` declarations and the general `pnpm nocobase config` workflow, see `references/configuration.md` in `nocobase-app-plugin-development` and `references/cli.md` in `nocobase-app-development`.

## Enable and verify the database store

1. Check for the default export of `@nocobase/app-plugin-config/server` in `server/plugins.ts`. The Default template registers it. Configure a working default database connection and apply pending migrations before startup if the deployment manages them separately.
2. Configure the same `secrets.keys` on every instance before storing sensitive values. The plugin seals them with the application's secrets service and includes them in key rotation.
3. The store defaults to `database` when this plugin is registered and the application has a default database connection, and to `none` otherwise. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to turn it off, then restart the instances. Switching stores leaves saved overrides behind and switching back can reactivate them.
4. Run `pnpm nocobase config check`, then `pnpm nocobase config status` to confirm the store and the expected nodes. Preview an eligible path with `pnpm nocobase config set <path>=<value> --target store --dry-run`.

## Keep instances in sync

Give each instance a distinct `config.node.id` (`APP_CONFIG_NODE_ID`) or leave it unset to generate one. Each instance sends a heartbeat every minute. After three minutes without one it counts as offline. A clean shutdown removes the node and stale records expire after a day.

A changed store revision triggers a notification. The default `inProcess` notifier reaches only its own process, so multiple online instances produce `CONFIG_NOTIFIER_LOCAL` in the output of `config status`. Other processes rely on revision polling every `config.sync.pollIntervalMs` milliseconds (`APP_CONFIG_SYNC_POLL_MS`, default `30000`). Setting it to `0` disables this fallback.

For prompt cross-process delivery, resolve `configNotifierRegistryToken` in a provider's `register()`, call `registry.register(name, factory, { sharing: 'shared' })` for an adapter that reaches every instance, and select its name with `config.notifier.adapter`. Publish change notifications without values. For coordinated restarts, the Host or cluster plugin supplies `restartOrchestratorToken`. Import both tokens from `@nocobase/app-server/config`. Check each online node for the current revision, errors and pending restarts after a change.

## Rotate keys and recover unreadable values

Put the new, higher-version key first in `secrets.keys` and keep previous keys available on every instance. Changing the current key signs users out. Preview with `pnpm nocobase secrets rotate --dry-run`, run `pnpm nocobase secrets rotate`, then use `pnpm nocobase secrets status` to verify that no values still need an old key before retiring it.

If a store contains sealed entries and no keys are configured, loading fails with `CONFIG_SECRET_REQUIRES_SEALED_STORE`. Restore the keys first. With keys configured, `CONFIG_STORE_UNSEALABLE` affects individual paths. Startup skips the affected override and falls back to the deployment value or code default unless a higher layer wins. Find the path and reason in the startup warnings or `pnpm nocobase config check`.

- **Key mismatch after a restore.** Restore the key that sealed the entry and restart with the correct key set. Rotate while the old key is still available.
- **Damaged data or plaintext at a secret path.** Replace the override from a trusted source with `pnpm nocobase config set --target store --from-env <path>=ENV_NAME` or remove it with `pnpm nocobase config unset <path> --target store`. Neither operation needs to decrypt the old entry. Run `config check` again and confirm the warning is gone.

## Migrate a writable path

When renaming or removing a `writable` field, include a migration in the owning plugin in the same PR to prevent `CONFIG_STORE_ORPHAN`. Declare `@nocobase/app-plugin-config` as a `peerDependency`. Import the helpers from `@nocobase/app-plugin-config/server/migration`, which loads only them (not the whole plugin as `@nocobase/app-plugin-config/server` does), pass full application paths and keep the migration's default transaction.

- Await `renameConfigStoreEntry(context, oldPath, newPath, { overwrite })`. By default an existing destination wins and the helper returns `skipped`, leaving both entries. If keeping the destination, explicitly remove the obsolete source. Use `overwrite: true` only when the source should replace it. Moving a sealed value requires the original keys to reseal it for the new path.
- Await `removeConfigStoreEntry(context, path)` for a deleted field. It can remove a sealed entry without opening it. Both helpers return `missing` when there is no source entry or the store tables do not exist yet.
- Await `seedConfigStoreEntries(context, [{ path, value, updatedBy }], { overwrite })` to move settings a plugin kept in its own table into the store. Values must be non-`null`; a path that already holds a value keeps it unless `overwrite: true`. It returns `seeded`, `skipped` or `missing`. Mark each secret entry with `secret: true` to seal its value with the application secrets keys and its full path. Use the migration transaction and let sealing errors abort it.

Test with a saved override and verify that the new path resolves correctly or the removed override is gone. Check for orphan warnings with `pnpm nocobase config check`. These helpers cover the database store only.
