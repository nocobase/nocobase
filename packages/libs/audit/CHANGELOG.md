# @nocobase/audit

## 3.0.0-beta.5

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- Updated dependencies [820f016]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.4

### Patch Changes

- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [f04a12b]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [41becc5]
- Updated dependencies [f7210cd]
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.2

## 3.0.0-beta.3

### Patch Changes

- eac8722: Release resources after failed startup or delivery, validate persisted job ownership, and handle long timer delays safely.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Minor Changes

- 5964de1: Set a global audit retention period through configuration, the environment or the runtime store. File destinations inherit it at startup unless they specify their own period.

### Patch Changes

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
- Updated dependencies [94a6905]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/secrets@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.4

### Patch Changes

- 5b4ae76: Keep business identifiers named `key` visible in audit snapshots and mask access and signing keys by default.
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [eb4004e]
  - @nocobase/app-server@5.0.0-beta.22

## 0.1.0-beta.3

### Minor Changes

- ead00ec: Harden request and configuration auditing. Configuration updates and restarts are now recorded through the same redaction rules as requests, with an `operationNameI18n` under `audit.operations.config`, and only while audit has an active destination; with audit disabled or without destinations they keep their default application log entry. Routes served through a forwarded router, such as a portal's, record the roles their own context authorized instead of an empty list, and with `autoDetect` a route hidden from the API document by a function is audited when that function returns `false`.

  Redaction no longer hides business fields such as `statusCode`, `countryCode`, `orderCode`, `postalCode`, `statement` or a business `state`, and now hides `privateKey`, `passphrase`, `pin`, `cvv`, `cvc`, `ssn` and `jwt`; the request log keeps hiding an OAuth callback's `code` and `state` query parameters. Custom `redact.fields` and `redact.paths` ignore case. String values are masked in fixed formats only: a value containing `Bearer` or `Basic` followed by any non-space text, or a JSON Web Token, is replaced whole, and each URL loses its user information, query, fragment and webhook token. An oversized snapshot is now marked `{ "$auditTruncated": true }`, with `size` when known, instead of `{ "truncated": true }`.

  Several `describeAudit()` declarations on one route combine, with settings a later one provides winning, settings it leaves out kept and `redact` rules adding up, and a dynamic declaration that throws is reported without turning auditing off. With body capture on, a failed response keeps only the `code`, `status`, `reason` and `domain` of a valid standard error body, still subject to the redaction rules and size limit, and a request rejected before its body was read no longer waits a second for it. Failed writes and dropped events are reported per destination at most once a minute with their count, the remainder at the end of the minute or at shutdown, and only a machine-shaped error code (otherwise `UNKNOWN`), and the file driver's streams belong to one application, so another application in the same process no longer shares their size limit or retention.

  The default template's `config.example.yml` now states that only one application instance may write to an audit file path.

### Patch Changes

- 585f28e: Load audit operation translations in the application's default language at startup, including when the runtime configuration store supplies the language.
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
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [9dc1490]
  - @nocobase/secrets@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19

## 0.1.0-beta.2

### Patch Changes

- a74b558: The runtime configuration store stays off by default (`config.store.type: none`); set `config.store.type: database` or `APP_CONFIG_STORE=database` to turn it on.

  The configuration plugin serves `GET` and `PATCH /api/config`, `GET /api/config/status` and `POST /api/config/restart`, guarded by the new «Application configuration · View / Change» permission (`settings:config.application`, `read` / `update`) and closed to the built-in Agent. Each item reports the redacted value the running instance uses (with the value after a restart as `pendingValue`), source, default without the store (`baseValue`, `baseSource`), a stored value a higher layer hides, a `status` (`default`, `customized`, `pendingRestart`, `lockedByEnv`, `readonly`) and the store operations the caller may perform. Writes return `takesEffect` (`now`, `restart`, `restartAll`, `shadowed`) with a `hint`; `changed` says whether the store changed and `changedPaths` lists the paths; a value an environment variable shadows is saved and reported with the variable instead of being refused, writing the current value changes nothing, and writing the default keeps the entry with a `CONFIG_STORE_EQUALS_BASE` warning. Audit records of `config.update` and `config.restart` carry paths, operations, revisions and the restart scope, never values.

  Instances share changes through a configuration notifier (`configNotifierRegistryToken`, `configNotifierToken`; the built-in `inProcess` adapter reaches one process, and a plugin registers one that reaches every instance) and poll the store revision every `config.sync.pollIntervalMs` (`APP_CONFIG_SYNC_POLL_MS`, 30 seconds by default). Each instance records its revision, pending restarts and errors in the `configNodes` table under `config.node.id` (`APP_CONFIG_NODE_ID`). `restartOrchestratorToken` lets a Host or cluster plugin restart instances. `app.config.items()` and `app.config.revisions()` describe the configuration for these entry points.

  The CLI writes the store without a running server with `config set|unset --target store`, reads node status from the database with `config status`, explains a value layer by layer with `config get --explain`, lists values by state with `config list --status`, and moves stored values between environments with `config store export|import|clear`, keeping sensitive values, connection-string credentials, copies of secrets and keys below a sensitive name sealed. The plugin's permission labels are translated into every supported language. `config get --json` reports sources as the API does: a deployment source is `deployment` with its `sourceName` instead of `file`, and each item lists its store `actions`. Every committed `app.config.update()` call, not only the API, announces the change to other instances and records the node's status.

- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.
- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/service-provider@0.1.0-beta.3

## 0.1.0-beta.1

### Minor Changes

- 888bca5: Configure audit body capture and additional redaction in application YAML. Body capture defaults to off, and target resolution can use any available context without reading disabled bodies. Application and route redaction use `{ fields, paths }`.
- c1f20c6: Rotate audit JSON Lines files by UTC date and configurable size with `rotating-file-stream`, and retain archives for at least the configured duration after the last write. Existing file paths become prefixes for dated, numbered segments. The previous unsegmented files stay in place.

## 0.1.0-beta.0

### Minor Changes

- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

### Patch Changes

- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [52d0b0d]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/secrets@0.1.0-beta.2

## 0.0.1

### Minor Changes

- Collect declared audit events, redact sensitive fields, and route events to configured destinations, including built-in JSON Lines files.
