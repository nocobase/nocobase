---
'@nocobase/config': minor
'@nocobase/app-server': minor
'@nocobase/app-plugin-config': minor
'@nocobase/app-cli': minor
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Remove the built-in `file` configuration store (`config.store.type: file`, `config.store.path`, `config.store.shared`, `appFileConfigStore`, `CONFIG_STORE_FILE_UNDER_HOST`, and the `@nocobase/config/file-store` subpath export) and introduce `configStoreRegistryToken` with `ConfigStoreProvider` in `@nocobase/app-server` so plugins can register runtime configuration store backends selected by `config.store.type`, mirroring `configNotifierRegistryToken`.

`ConfigStore` in `@nocobase/config` now supports optional `supportsSecrets?: boolean` (replacing hardcoded `store.name === 'file'` secret checks) and optional `shutdown?(): Promise<void>`, which `ConfigStoreProvider` invokes when the application shuts down. Store registrations in `configStoreRegistryToken` accept `{ requiresDatabase?, createNodeStatusReader? }`, binding `configNodeStatusReaderToken` only for the active store so multiple store plugins can coexist without colliding. Selecting an unregistered non-`none` `config.store.type` explicitly falls back to disabled writes with a `CONFIG_STORE_DISABLED` warning listing registered stores.

`@nocobase/app-plugin-config` now registers the `database` store through `configStoreRegistryToken`, and its HTTP routes (`GET /api/config/status`, `POST /api/config/restart`, conflict handling) and `@nocobase/app-cli` (`config check`, `config status`, `config set|unset --target store`) resolve any registered store and optional node-status reader from the registry instead of hardcoding package names or store names. Updated the Default template's `config.example.yml` and the plugin development skill's configuration reference accordingly.

Deployments that previously configured `config.store.type: file` (or `APP_CONFIG_STORE=file`) now fall back to disabled runtime writes (`none`) with a `CONFIG_STORE_DISABLED` warning, and values stored in the standalone YAML store file are no longer loaded; move those values into `config.yml`, environment variables, or a registered configuration store such as `config.store.type: database`.
