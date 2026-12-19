# @nocobase/drive

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.12

### Patch Changes

- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

## 0.1.0-beta.11

### Patch Changes

- 8433b9a: Export `parseDriveDiskConfig` and `DriveDiskConfigError` from the browser-safe `@nocobase/drive/validate` entry, so a settings form can check a disk configuration with the drivers' own rules before saving it.
- 18a8c01: Harden file storage and make it start cleanly.

  `@nocobase/app-plugin-file`: the content route under `accessPath` now serves a record only when its `disk` is the exposure's disk and its `key` is exactly `<storagePrefix>/<uuid>.<ext>` (`<uuid>.<ext>` at the root), so a record written through a broad create or update Policy can no longer read other files on the disk, such as `config-store.yml` under the storage directory. Content URLs of objects stored under an earlier `storagePrefix` answer 404 until the objects are moved and their records updated. Every upload stores `Content-Disposition: attachment` with the object, and redirect mode now redirects only to a signed S3 or OSS URL, for public objects too, that makes the storage answer as an attachment; on a local disk or a custom driver it streams the file with the same headers as stream mode, so an uploaded HTML file can no longer run on a storage origin. Redirect mode checks that the object exists before redirecting, so a missing object answers 404 there too, and stream mode opens an S3 or OSS object once instead of checking it first. `getStorageUrl()` signs a bare `{ disk, key }` as an attachment named after the key. Stored filenames also drop C1 controls and bidirectional formatting characters and are capped at 255 characters. `uploadOne` and `uploadMany` now hold every file to the exposure's `maxSize`, which is now a per-file limit in bytes rather than a cap on the whole body, or without one to the exposure disk's `drive.disks.<disk>.maxFileSizeMb` (413 `FILE_TOO_LARGE`); `uploadMany` accepts at most `maxFiles` files per request, default 20 (400 `TOO_MANY_FILES`); and the body may carry `maxFiles` such files plus their multipart envelope (413 `BODY_TOO_LARGE`). The body's size, the file parts in every field and each file's size are checked on the request stream as it arrives, with or without a `Content-Length` and for chunked requests, so a batch over a limit is refused as a whole and reading stops at once, and a file sent outside the `file` field is refused instead of dropped. The file storage routes answer `Cache-Control: private, no-store`; a disk check times each step out after 15 seconds, deletes its temporary file again once a write that outlived its timeout lands, keeps the disk busy until then, joins a check already running for the same disk, is recorded in the audit log and logs through the application's logger. `GET /api/file/storage` reads each setting's source from the configuration's provenance, so values from the configuration store, a deployment file or the environment show as `config`, adds `sources.urls`, shows an OSS custom domain's host and counts it in the location's source, no longer flags a directory named `..files` as outside the application, and counts each feature's files per disk (`stats.disks`). A rolled back upload now tries to remove every object even when one removal fails.

  `@nocobase/drive`: an S3 disk may omit `credentials` to use the AWS SDK's default chain, such as an IAM role; a disk with an unknown `driver` fails when used instead of silently becoming an S3 disk; `parseDriveDiskConfig()` accepts `oss` disks with the rules the OSS driver applies; OSS errors keep the upstream error `code` (such as `AccessDenied`) without the SDK message; and the local filesystem driver refuses to read the backup bookkeeping under `.nocobase-backup`.

  `@nocobase/app-server`: serving the page no longer creates Drive while the routes are built, so an application whose default disk is an `s3` disk without a bucket starts and an administrator can open the file storage settings to see why; an `s3` placeholder whose bucket holds only spaces is dropped like an empty one.

  `@nocobase/app-plugin-agents` and `@nocobase/app-plugin-mail` no longer create Drive while booting for the same reason: Agents falls back to the default upload limit until Drive can be created, and Mail creates Drive when an attachment is first stored.

  `@nocobase/app-template-default`: new applications no longer declare an empty `s3` disk, which the file storage page reported as incomplete; `config.example.yml` carries a commented S3 disk example instead.

- e3c0f34: Manage filesystem, S3 and Alibaba Cloud OSS disks and select a default through runtime configuration. Stored filesystem locations stay under the application's uploads directory.

## 0.1.0-beta.10

### Patch Changes

- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.

## 0.1.0-beta.9

### Minor Changes

- 28a7606: Add built-in backup commands, disk-specific path exclusions, and application compatibility checks for restore.

## 0.1.0-beta.8

### Minor Changes

- d88875e: Configure per-disk upload limits through Drive, validate issue, comment and conversation attachments with shared File helpers, and use the same limits for issue, comment and conversation upload checks and messages.

  Conversation attachment size errors now use `FILE_TOO_LARGE` in the `file` domain instead of `UPLOAD_TOO_LARGE` in `agents`. Online Agent attachment reading follows the stored disk limit.

  Upload limits are embedded in the page’s public configuration, so client startup requires no separate upload-policy request.

## 0.1.0-beta.7

### Minor Changes

- 22717d7: Support synchronous custom driver factories alongside existing configuration objects in `drive.disks`. Create drivers lazily through the shared application Drive provider, preserve Flydrive caching and fakes, and reject factory references where release artifacts require serializable Host configuration. Ship the `nocobase-drive` Skill with filesystem, S3, native Aliyun OSS, and custom driver guides, and direct application guidance to that shared documentation. Consumers reading disk configuration fields must narrow out factory functions first.

## 0.1.0-beta.6

### Minor Changes

- 89648ee: Add a native Aliyun OSS drive using the official server SDK, with access keys or ECS RAM role credentials, on-demand refresh, V4 signed URLs, file operations and ACL support. Handle input stream errors while credentials are loading so failed uploads reject safely without terminating the process. Default OSS transfer timeouts to ten minutes and allow a positive integer `timeout` in milliseconds (up to 2147483647), retained after credential refresh and bucket changes, so slow uploads and buffered downloads are not limited by the SDK default of sixty seconds. Metadata request timeouts remain unchanged. Allow OSS artifact storage in standalone App Hosts. S3 configuration and credential behavior remain unchanged. Validated with simulated metadata and the real OSS SDK request/signing chain; real ECS/OSS verification remains a follow-up.
- fe81e4b: Export `parseDriveDiskConfig` and `DriveDiskConfigError` to validate a disk configuration without echoing its values, and declare `forcePathStyle` and `supportsACL` on S3 disks as optional, since the S3 driver applies its own defaults when they are omitted.

## 0.1.0-beta.5

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.1.0-beta.4

### Patch Changes

- 5281fd1: Allow drive configurations to omit storage links so application startup succeeds when no symbolic links are configured.

  Display an empty links map in application configuration summaries when drive links are omitted.

## 0.1.0-beta.3

### Minor Changes

- 9536bf5: Drop `links` from `AppDriveConfig` and stop creating symlinks in `prepareDriveStorage`, which now takes no options and returns only `directories`.

  The change itself landed with the Hub deployment work, but only the packages on the other side of it were released: `@nocobase/app-server` shipped as `1.0.0-beta.7` without `links` in its drive configuration, while `@nocobase/drive` stayed at the previously published `0.1.0-beta.2`, whose `prepareDriveStorage` still reads `config.links`. An application installing both from the registry gets that pair — `app-server` declares `^0.1.0-beta.2`, so nothing rejects it — and crashes on boot with `TypeError: Cannot convert undefined or null to object` from `Object.entries(config.links)`. Releasing this package is what makes the two halves agree again.

## 0.1.0-beta.2

### Minor Changes

- ac3f033: Replace aggregated application configuration objects and config factories with typed module-owned configuration definitions. Applications now compose defaults, file providers, environment layers, validation, explicit reloads, and subscriptions through `AppConfig`, while providers read their configuration through `app.config.get(definition)`.

## 0.0.1-beta.1

### Patch Changes

- ce4eab8: Add a focused ServiceProvider plugin example with a tokenized heartbeat
  service, lifecycle management, and an HTTP status route. Pass the Application
  directly to providers and standardize service access through `app.container`.
- Updated dependencies [ce4eab8]
  - @nocobase/service-provider@0.0.2-beta.0

## 0.0.1-beta.0

### Patch Changes

- da1b1b0: 首次发布。
