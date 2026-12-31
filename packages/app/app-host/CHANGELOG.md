# @nocobase/app-host

## 3.0.0-beta.4

### Patch Changes

- 90a0130: Count reclaimable inactive file cache when checking Linux container memory for application starts.

  Export `sampleNodeMemory()` from `@nocobase/app-host/management` so node monitors can use the same reading as Host admission. It returns `totalBytes` (physical memory capped by any effective limit) and `availableBytes` (available memory before Host reserves and startup budgets).

- Updated dependencies [820f016]
- Updated dependencies [1952789]
  - @nocobase/config@3.0.0-beta.2
  - @nocobase/app-server@5.0.0-beta.29

## 3.0.0-beta.3

### Patch Changes

- 71dbb67: Remove circular imports in the CLI and app host, share CLI response error handling, and remove unused Docker archive readers.
- Updated dependencies [2632174]
- Updated dependencies [4e47726]
  - @nocobase/app-server@5.0.0-beta.28

## 3.0.0-beta.2

### Patch Changes

- 2bab457: Update the Koa dependency used by the App Host test suite to 3.3.1 or later.
- 89c33e2: Avoid retaining completed HTTP requests, close aborted WebSocket upgrades safely, report scheduled transition failures after sweeping healthy records, describe the built-in concurrency backend and reject overflowing relay intervals.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [89c33e2]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-websocket@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

- dda452b: Apps served in-process by the App host now see the address of the connection the host accepted. `getClientAddress()` reads it, so per-client rate limits and the authentication rate limits count each client separately instead of putting every request in one shared bucket.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [29323f4]
- Updated dependencies [94a6905]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [1fce6dc]
- Updated dependencies [3c72762]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/tar@3.0.0-beta.1
  - @nocobase/app-websocket@3.0.0-beta.1
  - @nocobase/config@3.0.0-beta.1
  - @nocobase/drive@3.0.0-beta.1
  - @nocobase/logging@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.36

### Patch Changes

- 3cdf9e2: Restore only the files of a complete backup with `filesOnly`, leaving the App's databases as they are, such as an external database that kept running after the backup was taken. The archive is still verified against those databases first; a files-only backup still cannot restore databases.
- ed9e0cb: Back up and restore only the configured KingbaseES schema, defaulting to public. Install matching sys_dump, sys_restore and ksql clients on the runtime node. The backup capabilities JSON now includes result.kingbase. Rebuild older applications with the updated CLI, server and backup library before deploying, backing up or restoring them on a new Host.
- 10b3e72: Speed up release packaging and installation with native tar and optional pigz, check archive entries before extraction, and include pigz in the default runtime image.
- Updated dependencies [ed9e0cb]
- Updated dependencies [10b3e72]
  - @nocobase/app-server@5.0.0-beta.23
  - @nocobase/tar@0.1.0-beta.0

## 0.1.0-beta.35

### Patch Changes

- 4c6ce56: Omit internal management routes from the default 404 response when a visitor requests a stopped or unknown application.
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [eb4004e]
  - @nocobase/app-server@5.0.0-beta.22

## 0.1.0-beta.34

### Patch Changes

- 2a91b6b: Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.

  Keep the previous configuration when a dormant application fails the check. Docker reports image preparation errors separately and leaves active backups running during the check.

## 0.1.0-beta.33

### Minor Changes

- 9190175: Back up and restore local application files without connecting to an external database, keeping remote disks as references.

### Patch Changes

- c11875f: Reduce deployment time and peak memory for large application archives by validating and extracting them with native tar and optional pigz.
- Updated dependencies [6dfdd78]
- Updated dependencies [9190175]
  - @nocobase/app-server@5.0.0-beta.21

## 0.1.0-beta.32

### Patch Changes

- 1ed6a72: Expose managed Host memory rotation decisions, process identity and inactive revision counts, and support targeted recovery without evicting running applications.
- Updated dependencies [585f28e]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [8433b9a]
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
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/config@0.1.0-beta.6
  - @nocobase/drive@0.1.0-beta.11

## 0.1.0-beta.31

### Minor Changes

- 83ea715: Allow App Hosts to reject new starts when capacity is full while keeping idle applications running.

  Managed Host status also reports whether one additional cold start fits and how much memory headroom remains.

- 975ab9d: Publish a running App's configuration safely: `publishAppConfig(appId, content, { revision, mode })` has the App check the configuration first and refuses invalid content, older revisions or, in `live-only` mode, changes that need a restart, all without changing the file or the App. It then replaces the file in place with the last three versions kept as backups, puts the previous file back when the reload fails or the publish cannot be recorded, and answers a result with the applied, pending and overridden paths instead of the reload result (which stays as `changedNamespaces`). Issues and status errors carry paths with a fixed message, never the App's own text, which may quote values; an App whose preview does not classify changes is refused in `live-only` mode, and one that cannot preview at all is refused before anything is written. A publish without a revision keeps the App's revision. A deployment of the same revision, such as after a Host restart, keeps the published configuration, also when the App then fails to start, and a backup runs with a copy of the configuration and records its revision as `configRevision`; a restore with a deployment carrying other configuration, inline or in a named file, is refused with `BACKUP_CONFIG_MISMATCH` before the App stops, and the restore command, the App deployed after it and a retry from the restored checkpoint run with the configuration that was checked, read once and kept as a copy for the retry, rather than one published since or a named file changed meanwhile; a retry whose copy is missing or changed, or whose earlier checkpoint recorded no configuration for a deployment that names a file, does not start the App (`RESTORE_CONFIG_MISSING`, `BACKUP_CONFIG_MISMATCH`). `getAppConfigStatus(appId)` reports where an App's configuration stands without values, `restartApp(appId, { reason })` logs why, and an in-process App can ask its Host to restart it through `scope.restartOrchestrator`. `describeHost()` reports the `configPublish: 2`, `configStatus` and `appRestart` capabilities, and each backend reports `liveConfigReload` (Docker: false). The App configuration's `preview()` now also answers which paths would apply at once, wait for a restart or are overridden.

### Patch Changes

- 0e168e9: Keep the App's container and its published configuration when a restart, restore or deployment fails: a Docker container that comes back unhealthy is stopped and kept so the previous configuration can start it again, and a published configuration file and its backups survive a failed restore. Configuration publishes and reloads over the Host's IPC channel are acknowledged at once instead of timing out after 30 seconds, counted revisions are always newer than a deployment id used as a revision, a restart an App asks for runs once per runtime and never restarts the runtime that replaced it, and rollback logs no longer carry configuration error details.
- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.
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
  - @nocobase/config@0.1.0-beta.5
  - @nocobase/drive@0.1.0-beta.10
  - @nocobase/logging@0.1.0-beta.9

## 0.1.0-beta.30

### Minor Changes

- eb58138: Let control planes opt in to App Host restores that report rejected deployments individually and continue restoring valid deployments.

### Patch Changes

- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
  - @nocobase/app-server@5.0.0-beta.15

## 0.1.0-beta.29

### Patch Changes

- 10906e8: Allow managed applications to be deployed at a nested base path.
  Allow standalone proxies to prepare upstream HTTP and WebSocket headers after resolving the target.
- Updated dependencies [10906e8]
  - @nocobase/app-server@5.0.0-beta.14

## 0.1.0-beta.28

### Minor Changes

- c6b8a62: Add a managed Host request that purges an application's business data while keeping its backup records and archives.

## 0.1.0-beta.27

### Minor Changes

- 63100e7: Back up and restore Apps on a managed Host with their own backup commands, deduplicated by operation ID: in-process Apps through a child process of the Host and Docker Apps through one-off containers on their image and volumes, with both backends reporting the backup capability. A restore refuses an incomplete backup, another release or an archive that does not verify before it stops the App, and is not repeated once its data is back; a restore that fails or is cancelled after that keeps the record that its data was restored.

### Patch Changes

- Updated dependencies [fcc0c18]
  - @nocobase/app-server@5.0.0-beta.11

## 0.1.0-beta.26

### Patch Changes

- 0e247f9: Allow configuring checksum and extraction worker deadlines through host.artifactWorker.timeoutMs, with a 120000 ms default and startup validation of the supported timer range.
- Updated dependencies [761fb01]
  - @nocobase/logging@0.1.0-beta.8

## 0.1.0-beta.25

### Patch Changes

- 375c285: Use OS-assigned ports for managed Hosts and discover their actual listeners through session-bound IPC readiness. Preserve strict explicit ports, reject bind failures without trusting unrelated HTTP listeners, and expose the current ready management client without starting a Host.

## 0.1.0-beta.24

### Patch Changes

- f60b678: Bound release downloads with configurable idle and total timeouts, retry a timed out read once, and allow cancellation while opening or transferring the artifact so queued deployments can continue.
- Updated dependencies [3112daa]
- Updated dependencies [3112daa]
  - @nocobase/app-server@5.0.0-beta.6

## 0.1.0-beta.23

### Patch Changes

- 6102557: Keep the expanded release when the App Host refuses a deployment for memory or capacity, so the retry after a recycle or a Host restart reuses it instead of extracting it again, and stop appending an unset active app limit to capacity errors. Show one state per app in the Releases app list and app overview, with a pending deployment taking precedence and the runtime's last failure as its detail, and word capacity refusals and the recycle wait in every supported language.
- @nocobase/app-server@5.0.0-beta.5

## 0.1.0-beta.22

### Patch Changes

- 2d18eb2: Support named connection contributions with database/<connection> migration and seed directories, keeping legacy flat plugin tasks on the default connection. Support application-owned database task coordination and pending-task selection while retaining complete history validation. Expose the database task lease for module lifecycle operations, recognize scoped app-plugin and app-module packages in CLI registration, removal and Skills, preserve third-party dependency patches in standalone builds, and prevent explicitly stopped deployments from restarting on incoming traffic while retaining their backend resource cleanup. Pass the complete connection inventory through both startup and CLI coordination.
- Updated dependencies [2d18eb2]
- Updated dependencies [3642d82]
  - @nocobase/app-server@5.0.0-beta.3

## 0.1.0-beta.21

### Patch Changes

- fb4659d: Bound archive workers with execution deadlines and deployment cancellation, terminate stalled processes before cleaning candidate files, and allow queued deployments to continue after failures.
- 8b82537: Admit preview applications by fixed capacity slots without rejecting transient heap usage, and force Host rotation through a single maximum-wait timer.
- fb4659d: Use live memory headroom and serialized bounded cold starts instead of static application slots, and recycle shared Hosts under memory pressure with whole-Host busy protection, atomic ingress handoff, bounded request drain after the maximum wait, background recovery that keeps management available, one retry for capacity-rejected deployments, status-aware idle activity and retryable proxy responses during Host restart/recovery.
- fb4659d: Default the extra system memory reserve to zero while retaining cold-start headroom and heap admission checks. Operators can still configure an explicit reserve for other processes.
- fb4659d: Show who shares an App's app host: a section on the App page lists the Apps of every environment running, starting, waiting or failed on it, why each holds a slot or waits (requests, connections, always running, recent use; not enough memory, the active App limit, a pending host restart), the shared process's memory as one total, a pending or running host restart, and environments whose Apps could not be restored. App badges show a refused start as waiting for a free slot, memory or the host restart.
- 437f24f: Show each shared app host once on the environments page as a capacity card — apps running against its limit, heap and process memory, restart state — linking to its running apps in the apps list (`GET /api/releases/hosts`, which needs the `rel.environments` `read` setting). The apps list shows each app's runtime state, with why on hover or a tap, and filters by environment and runtime state (`environmentId` and `runtimeState`, repeatable, applied before paging). An app's page says in one line why the host affects it — waiting for a slot or memory, not restored after the host restarted (`runtime.unrestored`), or the host restarting — instead of repeating the whole host. The App Host reports its `maxActiveApps` limit in its status counters.
- Updated dependencies [fb4659d]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
  - @nocobase/app-server@5.0.0-beta.2

## 0.1.0-beta.20

### Minor Changes

- 9417357: Cancel deployments before switching, replace older queued deployments of the same application, show live queue positions, and isolate archive verification and extraction from the application Host process.

### Patch Changes

- 215795d: Keep active preview connections alive, suspend hidden tabs after ten minutes, limit shared applications by heap budget without reclaiming applications used in the last minute, and rotate busy hosts within a bounded wait.

## 0.1.0-beta.19

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-server@5.0.0-beta.0

## 0.1.0-beta.18

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@4.0.0-beta.0

## 0.1.0-beta.17

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/app-websocket@0.1.0-beta.1

## 0.1.0-beta.16

### Patch Changes

- 89648ee: Add a native Aliyun OSS drive using the official server SDK, with access keys or ECS RAM role credentials, on-demand refresh, V4 signed URLs, file operations and ACL support. Handle input stream errors while credentials are loading so failed uploads reject safely without terminating the process. Default OSS transfer timeouts to ten minutes and allow a positive integer `timeout` in milliseconds (up to 2147483647), retained after credential refresh and bucket changes, so slow uploads and buffered downloads are not limited by the SDK default of sixty seconds. Metadata request timeouts remain unchanged. Allow OSS artifact storage in standalone App Hosts. S3 configuration and credential behavior remain unchanged. Validated with simulated metadata and the real OSS SDK request/signing chain; real ECS/OSS verification remains a follow-up.
- Updated dependencies [89648ee]
- Updated dependencies [fe81e4b]
- Updated dependencies [5fe8773]
- Updated dependencies [49f61b9]
  - @nocobase/drive@0.1.0-beta.6
  - @nocobase/app-server@2.0.0-beta.8

## 0.1.0-beta.15

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/app-websocket@0.0.2-beta.0
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/drive@0.1.0-beta.5
  - @nocobase/logging@0.1.0-beta.7

## 0.1.0-beta.14

### Minor Changes

- 37c8d20: An App's deployment spec carries environment variables (`HostDeploymentSpec.env`), given to that App alone: an in-process App reads them as its scope's environment (`AppDefinition.env`, `AppScope.env`), and a Docker App gets them in its container, before the variables the container sets itself, which they never replace. The Host's own environment stays as it was, and values are never logged.
- 37c8d20: Apps can now be on-demand. A deployment spec takes `idleStopMs` (stop the runtime after that long without a request; `0` never) and `dormantAfterMs` (after that long, also remove the expanded release while keeping the definition, configuration and data; the next request expands it again from the artifact store). A request to a stopped or dormant App starts it: a browser page waits briefly and then gets a self-refreshing "starting" page, other requests wait and then get a 503 with `Retry-After`. The managed status reports each App's `lifecycle` (`running`, `starting`, `stopped`, `dormant`, last access) and `counters` of activations, idle stops, dormancies and preparations, and a restarted Host keeps dormant Apps dormant. A per-App `resourcePolicy.idleTtlMs` of `0` now means never, and changing only these policies no longer restarts a running App. New Host settings: `activationHoldMs`, `activationWaitMs`.

### Patch Changes

- 37c8d20: Identify an installed artifact revision by its archive checksum when deploying, as restoring already does, instead of reading and hashing every expanded file again. A large application release (about 42,000 files, 366 MB expanded) spent 3 to 8 seconds of each deployment in that hash.
- 37c8d20: Let `AppHostSupervisor` restrict what the Host child inherits: `env.allow` passes only the listed variables (plus `PATH`, `HOME`, `TMPDIR`, locale and Node settings) instead of the whole environment, `uid`/`gid` run it as another user, and `launchPrefix` starts it through a wrapper such as `setpriv` or `sandbox-exec`. A child that cannot be started now fails the start with a clear error instead of ending the supervising process.
- 37c8d20: Extend the managed Host's management service, additively, for control planes that run several environments on one Host. A deployment set or deployment may name a scope (`HostScope`: one control-plane environment, with an optional backend, its settings and its credentials): each scope keeps its own desired set and revision, so restoring one never touches another's Apps, and an App belongs to one scope (`APP_OWNED_BY_OTHER_SCOPE`). A deployment may carry an `operationId`: it runs at most once, and `getOperation(id, { scope })` reads its outcome from an operation log that outlives the process (`host.controlDir`, `APP_HOST_CONTROL_DIR`, `control/` next to the revisions directory by default). `getStatus` takes `{ scope, appIds }` and reports the scope's revision; deployment statuses report `scopeId`, `operationId` and `version`. New calls: `describeHost`, `checkScope`, `readAppLogs`, and `removeDeployment(appId, { purgeData })`. Callers that send none of this, such as the Hub, see the Host as before.

  Add `external-service` activation backends (`ServiceBackend`), which run each App as a service of its own and let the Host listener forward its HTTP and WebSocket traffic, with the registry's on-demand start, idle stop, dormancy and a start-first switch; deployment specs gain `images` (release images by digest) and `hostname` (subdomain routing). Backends are passed to `createAppHost({ backends })` and `runAppHostCli`, configured under `host.backends.<name>`; a Host refuses to offer one beside the in-process backend unless `host.trustedApps` is set. `AppHostSupervisor.create()` supervises a second Host child. A managed Host child that is told to stop frees its port at once and lets deployments under way finish and record their outcome first, also when its supervisor was killed (broken output pipes no longer end it); an IPC request with an unknown method is now answered with an error instead of being ignored.

- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/config@0.1.0-beta.2

## 0.1.0-beta.13

### Patch Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.
- Updated dependencies [e123790]
  - @nocobase/app-server@2.0.0-beta.0

## 0.1.0-beta.12

### Minor Changes

- e44f49c: `@nocobase/hub-cli` deploys to named remotes and builds for the Hub. `hub remote add <name> <url>`, `hub remote list` and `hub remote remove` keep the Apps an application deploys to in the committed `.nocobase/hub.json`, where a remote URL is `<Hub URL>/apps/<App ID>` and the first remote is the default; every command takes `--remote <name>`. `hub auth login` saves an API key for a remote after the Hub accepts it, asking for it without echoing it or reading it from standard input with `--with-token`, in `$XDG_CONFIG_HOME/nocobase/hub-credentials.json` (`%APPDATA%\nocobase` on Windows), readable by its owner only; `hub auth logout` removes it and `hub auth status` checks every remote's key. `hub deploy` and `hub upload` now read the platform the Hub runs Apps on and run `nocobase build --target … --node-version … --tar` for it before uploading; `--no-build` uploads the existing archive and `--file` another one, each checked against the Hub's platform first (`BUILD_TARGET_MISMATCH`). `hub deploy` uploads, then deploys through the Hub's deploy endpoint, so an archive the Hub already has is deployed as its existing Release instead of failing with `NO_DEPLOYMENT`; its `--idempotency-key` is the deployment's retry identity, and the upload is keyed by the archive checksum.

  `hub remote add` warns when the App root's `.gitignore` ignores `.nocobase/`, as applications generated by an earlier `@nocobase/create-app` do; the line has to go for the remotes to reach another checkout. `hub auth status` reports a key as rejected only when the Hub rejects it (`INVALID_API_KEY`, `API_KEY_FORBIDDEN`); a Hub that cannot be reached or answers something else leaves the key unchecked. `--timeout` bounds each request to the Hub and the wait for a deployment rather than the whole run, and a request that outlasts it fails with `TIMEOUT` (exit 3) instead of `RESULT_UNKNOWN`. Under the default `--idempotency-key`, deploying a Release the App deployed before and has since moved on from, as `hub deploy --release-id` does to roll back, deploys it again instead of answering with the earlier deployment; running the same command again still repeats nothing. A 404 that does not come from the Hub, as at a mistyped remote URL, fails with `HUB_NOT_FOUND` and points to `hub remote list`, and Ctrl-C at the `hub auth login` prompt cancels with `LOGIN_CANCELLED` (exit 130).

  Breaking: `HUB_URL`, `HUB_APP_ID` and `HUB_API_KEY`, from the environment or the App root `.env`, and the `--hub`, `--app-id` and `--api-key` flags are removed. Migrate with `pnpm nocobase hub remote add origin <Hub URL>/apps/<App ID>` and `pnpm nocobase hub auth login` (`echo "$HUB_KEY" | pnpm nocobase hub auth login --with-token` in CI). Under `--json`, `hub upload` no longer reports `operationId`, `hub deploy` reports `reused` for a reused deployment, and a build adds `buildTarget`. The package root exports `publish`, `HubClient` and `parseRemoteUrl` in place of `publishToHub` and `publishRelease`.

  Breaking for `@nocobase/app-plugin-hub`: `POST /api/hub/apps/:appId/releases` only uploads. It no longer accepts the `application/vnd.nocobase.release-upload.v1` configuration-prefixed body or `X-Hub-Config-Length`, ignores `X-Hub-Deployment-Intent` and `X-Hub-Wait`, and returns 200 with the Release, `releaseId` and `reused`; deploy through `POST /api/hub/apps/:appId/deploy`. An older hub-cli uploads but no longer deploys in the same request. An upload whose `nocobase.buildTarget` names another platform, architecture, Node major or Linux C library than the Host's is rejected with `422 BUILD_TARGET_MISMATCH` before anything is stored. `GET /api/hub/apps/:appId` reports the Host's `buildTarget` and, like `GET /apps/:appId/deployments/:deploymentId/status`, accepts a publishing key holding either scope for the App. Which routes a publishing key may call is declared with each route rather than matched by a separate pattern.

  `@nocobase/app-host` reports `runtime` — the Host process's `platform`, `arch`, `libc`, `nodeAbi` and `nodeMajor` — in `HostStatus`. The `nocobase-deployment`, `nocobase-app-development` and `nocobase-app-upgrade` Skills describe the remote, `hub auth login` and the build inside `hub deploy`, and the upgrade edge cases list the migration for an existing application.

### Patch Changes

- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [7dbc54b]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [0b933b3]
- Updated dependencies [21d274c]
  - @nocobase/app-server@1.0.0-beta.33

## 0.1.0-beta.11

### Patch Changes

- e77641b: Point plugin guidance at `@nocobase/jobs` for background work, and at the rebuilt `@nocobase/queue` only for what jobs cannot do

  The Scheduler Skill now hands a target's lengthy work to a `JobExecutor` owned by the target's Provider, with the occurrence's own execution record as the reference, so a repeated start of the same occurrence returns the same reference; the job decides and reports its terminal outcome itself, because it cannot tell which executor attempt is the last. Recurring work without administrator visibility goes to a `ScheduleExecutor`, and only a one-time delay goes to a queue. Its description of Scheduler's own backend now names the jobs service and `scheduler.jobs` instead of the removed `queue.queues.schedule` connection. The Notification Skill's diagnostics check the jobs configuration Deliveries run on instead of a queue manager.

  The plugins' `AGENTS.md` list `@nocobase/queue` as a host-owned contract rather than a job registry. The jobs README states that background work goes there by default, the i18n Skill speaks of background jobs rather than queue jobs, and the departments example no longer composes the removed `QueueProvider` in its tests.

- Updated dependencies [9291dbb]
- Updated dependencies [e77641b]
  - @nocobase/app-server@1.0.0-beta.32

## 0.1.0-beta.10

### Patch Changes

- b00290d: Declare `tsx` and `typescript` as peer dependencies of `@nocobase/app-tools`, and stop loading the TypeScript compiler on every `pnpm dev`.

  `dev` spawns three executables it never imports — `vite`, `tsx`, and `nocobase` — and only two of them were declared. `tsx` sat in `devDependencies`, which are not installed for a consumer, so an application that installed `@nocobase/app-tools` from a registry carried no statement that it needed one. Nothing caught it: every template declares `tsx` for its own use, so the binary resolves in this repository and in any application generated from a template, and is absent only in an application that never installed it. Neither `pnpm deps:check` nor `pnpm peers:check` could have caught it either, because both read import specifiers and a spawned binary has none. Both checks now cover `packages/tools`, the package README carries a table of the executables these scripts spawn, and AGENTS.md records that a spawned tool is a dependency too.

  `typescript` moves from `dependencies` to `peerDependencies` for a different reason. It is imported directly, to parse `server/plugins.ts` without running it, while the build compiles through the application's own `pnpm exec tsc`. That is two copies, and a version split between them fails silently: the application compiles syntax the older parser then cannot read, `resolvePluginWatchIncludes` returns nothing, and editing a workspace plugin quietly stops restarting the server. **An application that does not already declare `typescript` must add it** — every template does, so an application generated from one needs no change.

  That parse is now gated as well. It can only ever name a workspace neighbour, so a `server/plugins.ts` naming none of them is answered without importing the compiler at all. Every `pnpm dev` in a generated application was loading 24 MB of TypeScript to be told there was nothing to watch. `resolvePluginWatchIncludes` is asynchronous as a result.

  `cross-spawn` and `tar` move to the workspace catalog, which also settles `tar` on a single range: `@nocobase/app-host` and `@nocobase/app-plugin-hub` were one minor version behind the four other declarations. The three templates drop their own `cross-spawn` and `tar` entries, which nothing in them has imported since these scripts moved into `@nocobase/app-tools`.

- Updated dependencies [8f1ead4]
- Updated dependencies [77d34b6]
- Updated dependencies [a1a8690]
  - @nocobase/app-server@1.0.0-beta.24

## 0.1.0-beta.9

### Patch Changes

- 3187ace: Wait for a contended migration or seed lock instead of failing on the first conflict, report who holds it, and stop abandoning it held when a restart interrupts startup.

  Acquiring the lock now retries with backoff until `lockAcquireTimeoutMs` — a new Migrator and Seeder option defaulting to 30 seconds — so the brief overlap between two starts resolves itself rather than surfacing as an error. A conflicting insert is treated as contention on its own: the previous implementation re-read the lock row to decide what to report, and a holder that released in between left the driver's `UNIQUE constraint failed` text as the whole explanation. When the wait does expire, the message names the holder recorded in `locked_by`, the time in `locked_at`, how long it waited, and that the row has to be deleted if the process holding it was killed. An insert that keeps failing while the lock table holds no row is still reported as the driver error it is, rather than being retried until the timeout.

  Startup watches `SIGINT` and `SIGTERM` from before the application boots until the HTTP server registers its own handlers. Migrations and seeds run in that window, and Node's default disposition terminated the process outright, so a `tsx watch` restart triggered by a dependency install left the lock held by a process that no longer existed and the next start had to wait it out. The signal is now recorded, startup finishes and releases the lock the ordinary way, and the application shuts down instead of listening. A second signal still forces the exit. `watchStartupShutdownSignals` is exported for hosts that run their own startup sequence, and the app-host CLI uses it: its handlers were registered before the host existed, so a signal during startup exited the process immediately and abandoned the same locks.

  Migrations and seeds share one lock implementation, so contention behaves and reports identically for both.

- Updated dependencies [fa01814]
- Updated dependencies [ca3188e]
- Updated dependencies [fa01814]
- Updated dependencies [7bde7bd]
- Updated dependencies [5380642]
- Updated dependencies [3187ace]
  - @nocobase/app-server@1.0.0-beta.23

## 0.1.0-beta.8

### Minor Changes

- e13ed84: Organize Hub storage by ownership, add explicit managed revision and log directories, retain legacy layouts, and provide an offline migration preview and copy workflow. Keep standalone Hub data outside build output and place template build archives under storage/exports with matching publishing defaults.
- e13ed84: Persist per-deployment phase and failure logs and expose application runtime logs in Hub with scoped access, incremental reading, retention, and independent file and console outputs.

  Unify runtime logging configuration and source routing, merge default outputs into app files, connect workflow diagnostics with execution identities, and preserve legacy configuration and historical log readability.

  Enforce hosted capture policy, declare the Host server runtime peer, merge paged source logs chronologically with bounded opaque cursors, and preserve correlation and error details when truncating oversized records. Handle expired scans explicitly in the Hub viewer and downloads.

  Route HTTP request logs to separate request files by default in all application templates.

- e13ed84: Unify application directory fields and path helpers in AppPaths, shared by configuration factories, runtime and Application. Replace ConfigPaths and runtime.configPaths with AppPaths and runtime.paths, and construct applications through createAppFromRuntime so Host logging policy and the runtime application reference are wired consistently.

  Standalone applications declare their deployment root separately from their code root. Configuration and default persistent storage use that deployment root in both source and compiled execution. Explicit storage paths take precedence over HUB_STORAGE_DIR, and embedded applications retain Host-provided volumes.

  Standardize Hub storage and expanded releases on the hub, host and apps layout, remove legacy layout detection and offline storage migration commands, and replace appDeploymentsDir with appRevisionsDir. Expanded releases use appRevisionsDir/<appId>/<sha256>; standalone discovery records the selected revision. Consumers must update removed path and storage APIs and configure existing data locations explicitly before adopting this release. Rebuild application artifacts with the updated runtime and templates.

### Patch Changes

- e13ed84: Make development logs concise and application-scoped while retaining structured file diagnostics. Route configuration and authentication diagnostics through application logging, reduce routine startup and request noise, distinguish optional AI Skill directories from missing configured paths, and align development console settings across templates. Document that deployed applications need rebuilding to adopt the current logging protocol.
- 00362cf: Restore colored log levels in the development terminal. Replacing the pino-pretty transport with `console.pretty` dropped the ANSI escapes, so INFO, WARN and ERROR lost the colors developers had in v2. Pretty output colors the level label again, using the previous palette, and only when it helps: `console.color` decides when set, otherwise a terminal check applies, `NO_COLOR` disables the escapes, `FORCE_COLOR` requests them, and piped or captured output stays plain. Structured console output, journals and log files still never contain escapes. Applications pass an explicit `logging.console.color` (or `hub.logging.apps.console.color`) through to the logging library. A managed App Host child inherits a pipe and cannot see the terminal its output is relayed to, so the supervisor requests `FORCE_COLOR` for it when the environment states no preference, and captured child output drops terminal escape sequences so the Hub log viewer keeps showing readable text.
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
- Updated dependencies [00362cf]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
  - @nocobase/app-server@1.0.0-beta.19
  - @nocobase/logging@0.1.0-beta.5

## 0.1.0-beta.7

### Patch Changes

- d927494: Fix development startup of generated Hub applications by selecting the App Host launcher from the loaded package format, preserving source development in the workspace and using compiled JavaScript in installed packages. Keep the optional application configuration commented out so an empty YAML section cannot override application identity defaults during production startup. Correct the AI Employee plugin Skill namespace so generated applications can synchronize their registered plugins' Skills.

## 0.1.0-beta.6

### Patch Changes

- 1decf5f: Report which deployment phase failed, and why, instead of a bare summary

  A failed deployment told an operator what went wrong without saying where. Reporting went through `rootErrorMessage`, which walks an error's `cause` chain to the innermost failure and discards every wrapper along the way, so `Cannot find package 'hono'` was the whole of it — with nothing to say whether the package was missing while the artifact was being installed or when the application started, which are different faults with different fixes.

  Artifact installation now records each phase as it completes, and a failure reports the phase it died in together with the phases that had already succeeded: `Deployment failed during discovery after artifact download 1.2s, extract 3.4s: ...`. `AppCreateFailedError` and `AppReloadFailedError` fold their cause into their own message, so the reason survives the Host IPC boundary, which serialises an error to its message alone. An `AggregateError` is unfolded rather than summarised, so a failed replacement reports both the activation failure and the failed restore.

  Deployment status reporting uses those messages instead of digging out the innermost cause. `rootErrorMessage` remains for matching an underlying failure, alongside a new `fullErrorMessage` for anything an operator reads.

  Only phase names, durations, and error messages are included. Subprocess output is deliberately left out, because a dependency install prints registry URLs and authentication traces, and this string is stored and shown wherever a deployment is.

## 0.1.0-beta.5

### Patch Changes

- e11b855: Fail with a clear error when managed app-host port discovery reaches the TCP port limit.
- e11b855: Republish managed application configuration before activating a stopped deployment.
- e11b855: Read the application manifest from `dist/package.json` when loading `pnpm build --tar` artifacts.
- Updated dependencies [f17f3a6]
- Updated dependencies [ceb356b]
  - @nocobase/config@0.1.0-beta.1
  - @nocobase/logging@0.1.0-beta.4

## 0.1.0-beta.4

### Minor Changes

- a864497: Add standalone and Hub-managed host modes, startup-only YAML or JSON host configuration, FS and S3 release deployment through NocoBase Drive, strict desired deployment reconciliation, file configuration path selection, host-owned structured logging, shared ws-backed App WebSocket handling, private authenticated child-process management over Node IPC, and bounded managed-host crash recovery. Managed deployments use checksum-addressed immutable revision directories, stop-first Runtime replacement with bounded graceful request draining, and a three-revision local cache for fast rollback. Rename the Host's in-process runtime implementation to `InProcessAppHandle`.

### Patch Changes

- a864497: Wait for prior revision cache cleanup before resolving or restoring the next deployment. Reject configuration publishing when the application is not registered or has no runtime configuration file instead of reporting success.
- a864497: Register the Application Hub in the Hub template and provide an application control plane. Release artifacts supply their version and an optional `config.example.yml` or `config.example.yaml` template, while applications choose Config file or External configuration and reserve Hub-managed configuration for a future database-backed implementation. Hub actions reconcile only the selected application, reuse an already installed matching artifact, report deployment phase timings, and support removing an application and its persisted resources. Separate Hub desired configuration files from Host-owned runtime configuration, rebuild recovery targets when Host becomes ready, and split the management page into business modules.

## 0.0.1-beta.3

### Patch Changes

- Updated dependencies [174eab5]
- Updated dependencies [174eab5]
  - @nocobase/app-server@1.0.0-beta.4

## 0.0.1-beta.2

### Patch Changes

- 7cdffbd: Add a runnable Koa fixture that adapts Koa's Node HTTP handler to the embedded app Fetch contract, and load workspace TypeScript exports correctly from the app-host development scripts.
- 7cdffbd: Add declarative application Runtime Definitions, shared application Scope, path, and disposal contracts, reusable Node standalone Scope and environment loading utilities, and focused Runtime Config section resolution. Resolve plugins before config factories and pass the complete resolved Runtime into application assembly, making Runtime plugins the single source for both configuration contributions and provider or route registration. Use the shared Runtime assembly across app-host and the default application template so embedded and standalone modes no longer maintain separate structural copies. Remove the template-local Scope and config-loading infrastructure, require standalone entrypoints to pass their resolved application root explicitly, and remove the legacy `/v2/api` proxy contract in favor of each application's local `/api` router.
- Updated dependencies [b049266]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [ce4eab8]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
  - @nocobase/app-server-kit@0.1.0-beta.2

## 0.0.1-beta.1

### Patch Changes

- 0465323: Expose application configuration paths to server plugins and add helpers for mounting redirect responses below an application's base path. Application hosts now rewrite root-relative redirects returned by embedded applications so installation and other redirects remain inside the mounted application.
- Updated dependencies [0465323]
  - @nocobase/app-server-kit@0.0.1-beta.1

## 0.0.1-beta.0

### Patch Changes

- da1b1b0: 首次发布。
- Updated dependencies [da1b1b0]
  - @nocobase/app-server-kit@0.0.1-beta.0
