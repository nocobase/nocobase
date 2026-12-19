# @nocobase/service-provider

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.3

### Minor Changes

- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.

## 0.0.2-beta.2

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.0.2-beta.1

### Patch Changes

- fb1a752: Make the shared service-provider runtime environment-neutral and add a matching universal ESLint configuration for libraries that do not depend on Node, browser, or React globals.

## 0.0.2-beta.0

### Patch Changes

- ce4eab8: Add a focused ServiceProvider plugin example with a tokenized heartbeat
  service, lifecycle management, and an HTTP status route. Pass the Application
  directly to providers and standardize service access through `app.container`.

## 0.0.1

### Patch Changes

- Add the service container, typed service tokens, and service provider lifecycle infrastructure.
