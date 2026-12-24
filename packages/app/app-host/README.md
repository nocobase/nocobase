# @nocobase/app-host

Standalone runtime host for NocoBase apps.

From the repository root:

```bash
pnpm --filter @nocobase/app-host build
APP_REVISIONS_DIR="$PWD/packages/app/app-host/fixtures/app-dist" pnpm --filter @nocobase/app-host start
```

The workspace start scripts use `tsx` because internal package exports resolve
to TypeScript source during monorepo development. Published package exports
resolve to compiled JavaScript instead.

When embedding `AppHostSupervisor`, use `driver: 'auto'` to follow the loaded package: a supervisor loaded from TypeScript launches the source CLI with `tsx`, while a supervisor loaded from compiled JavaScript launches the compiled CLI with Node. This selection is independent of `NODE_ENV`, so an installed package can run in development without shipping its sources. An omitted driver still defaults to `node`; explicit `node` and `tsx` selections keep their existing behavior.

By default the host listens on `127.0.0.1:3000` and discovers deployed apps
from `./storage/apps/revisions` in the current working directory.

The CLI loads the `host` namespace once at startup. It accepts `.yml`, `.yaml`,
and `.json` files. Set `APP_HOST_CONFIG_PATH` to an explicit file or extensionless
path; otherwise the host discovers `config.yml`, `config.yaml`, or `config.json`
in that order. Environment variables override file values.

```yaml
host:
  mode: standalone
  server:
    host: 127.0.0.1
    port: 3000
  artifact:
    driver: fs
    location: ./storage/apps/artifacts
    visibility: private
  logging:
    level: info
  appRevisionsDir: ./storage/apps/revisions
  appVolumesDir: ./storage/apps/volumes
```

The Host owns its logging lifecycle. Both development and production write JSON Lines to `storage/host/logs/host.<UTC-date>.<part>.log` and independently emit terminal output. `host.logging.console.pretty` defaults to true in development and false in production. Configure `host.logging.file` with `enabled`, `name`, `retentionDays`, `maxFileSizeMB`, and `maxTotalSizeMB`; `APP_HOST_LOG_LEVEL` overrides the level. The Host selects source `host` explicitly, so no `default` option is needed. See [logging configuration](../../libs/logging/README.md).

Hosted App runtime logs, including lifecycle and initialization failures, belong to `storage/apps/volumes/<appId>/storage/logs/app.<UTC-date>.<part>.log`. App sources share that file unless `logging.loggers.<source>.file.name` selects a separate file. The Host passes capture policy and App/deployment/runtime identities to compatible application runtimes. Hub deployment journals remain separate, with one file per deployment operation.

The directories have separate lifecycles:

```text
storage/
  apps/artifacts/           immutable release archives
  apps/revisions/<appId>/   standalone package or managed revision cache
  apps/volumes/<appId>/      persistent configuration and storage/
```

The Host lists each archive before extracting it. On Unix it uses GNU tar or bsdtar with pigz when available, otherwise standard gzip. Windows and systems without a supported tar use the Node.js tar package. A failed native listing or extraction fails deployment. The build materializes symbolic links before packaging. Archives can contain files, directories and hard links within the archive, but no symbolic links, special files, absolute paths, `..` components or entries under the reserved root path `.nocobase-artifact.json`.

Archive hashing and extraction run one worker at a time per Host. Each worker has a 120-second execution deadline (queue wait excluded). Set `host.artifactWorker.timeoutMs` (or `artifactWorker.timeoutMs` in `createAppHost` options) to override it for both checksum verification and extraction; for example, `600000` allows ten minutes per worker. The default is `120000`; the value must be an integer from 1 to 2147483647, and invalid configuration fails startup. Timeout errors name the phase and configured milliseconds. This does not change download deadlines or Docker deployments, which do not use these workers. Deployment cancellation aborts queued or running archive work. On cancellation, timeout or worker error, the Host sends SIGTERM, escalates to SIGKILL after one second if necessary, and waits for process close before cleaning temporary archives/staging directories and advancing the queue. A failed or cancelled candidate does not replace the selected revision.

Remote artifact reads have a 60-second idle timeout (including waiting for the storage stream) and a ten-minute total deadline per attempt. Set `host.artifactRead.idleTimeoutMs` and `host.artifactRead.timeoutMs` to override them; each must be an integer from 1 to 2147483647. A read timeout retries once with a fresh archive; other storage errors and cancellation do not retry. Cancellation stops waiting for storage immediately and destroys a late stream when it arrives. The Drive API cannot abort a pending storage request before it returns a stream, so the underlying driver's request may remain pending independently of the deployment. Failed or cancelled reads clean partial archives and release the deployment queue. Read logs include `attempt`, `bytes`, `readDurationMs`, both configured limits and `reason` (`complete`, `idle`, `total`, `cancelled` or `error`). Installed revision cache hits and direct local filesystem artifacts bypass downloading.

## Host modes

The host defaults to `standalone` mode. It discovers local app definitions and
activates an app lazily when its first request arrives.

```bash
APP_HOST_MODE=standalone app-host
```

`managed` mode is intended for a Hub-controlled host. It does not register apps
from the local directory, and its application HTTP server does not expose the
app management endpoints. Only minimal liveness and readiness probes remain on
that server; management uses a private transport.
The Hub supplies complete host deployment sets over an authenticated
Node IPC channel. Each artifact reference identifies one immutable `.tar.gz`
object by Drive key, version, app ID, and SHA-256 checksum. The host reads that
object through its configured `@nocobase/drive` FS or S3 disk, verifies it,
expands it to the immutable
`apps/revisions/<appId>/<sha256>` directory, prepares writable
storage at `app-volumes/<appId>/storage`, and reports reconciled state back to
the Hub. Each Runtime keeps the exact revision root it was started from, so an
old Runtime cannot observe the new Runtime's code or static assets while it is
draining. An installed-artifact marker lets later reconciliation of the same
Release checksum reuse the expanded directory without downloading, hashing, or
extracting the archive again. After a successful replacement, the Host retains
the three most recently used expanded revisions for fast rollback and prunes
older local revisions in the background. Deployment history and Release
artifacts have independent retention policies. Host logs report checksum,
extraction, discovery, activation, previous-runtime destruction, and cache
pruning durations so slow deployments can be attributed to a concrete phase.
For file configuration, the deployment set may select an absolute path or the default
`app-volumes/<appId>/config` path. Non-file configuration providers are handled
by the app and do not involve the host. Runtime replacement is stop-first with
bounded graceful request draining. If activation fails, the Host attempts to
recreate the previous Runtime from its unchanged definition and immutable
revision; this is not a guarantee of zero downtime for long-lived connections
or incompatible database migrations.

```bash
APP_HOST_MODE=managed app-host
```

The mode is fixed for the lifetime of the host process. A managed host never
falls back to standalone discovery when its Hub connection is unavailable.
A managed supervisor uses an OS-assigned TCP port when `port` is omitted or `0`. The child binds once and reports the actual port over its launch-session IPC channel before readiness checks begin; the supervisor never probes and releases a prospective port. An explicit positive port is strict: a bind conflict fails startup with `EADDRINUSE`, even if an unrelated server on that port answers health checks. Read the current endpoint from `getInfo().targetUrl` and the actual ready listener from `getInfo().port` after each start or restart. Wildcard bind addresses resolve to loopback connection targets. Standalone supervisors keep their existing default-port selection.

`getReadyManagementClient()` observes the ready child's IPC client without starting it, returning `null` when unavailable. Resolve it for each operation instead of retaining a client across child restarts. Runtime endpoints and clients may change; persistent revisions, volumes, control data and application-owned node identities do not.

The spawning supervisor automatically restarts an unexpectedly exited managed
host with bounded exponential backoff and replays its latest accepted deployment set.
The current runtime capability is `in-process`; Worker and Process backends can
be registered through the backend router contract but are not advertised until
their isolation runners are implemented.

The application Drive uses the App `storage` directory as its default private
filesystem disk. There is no default public filesystem disk or public storage
route; revisions remain immutable and contain no runtime-created storage links.

The package fixture shows the supported single-level deployment layout:

```text
packages/app/app-host/fixtures/app-dist/
  demo/
    package.json
    dist/client/index.html
    dist/client/assets/...
    dist/server/embedded.js

  service/
    package.json
    dist/server/embedded.js

  koa/
    package.json
    dist/server/embedded.js
    dist/server/koa-fetch-adapter.js

  lifecycle/
    package.json
    dist/client/index.html
    dist/client/assets/...
    dist/server/embedded.js

  ws-demo/
    package.json
    dist/client/index.html
    dist/client/assets/...
    dist/server/embedded.js
```

The public URL is also a single level:

```text
http://127.0.0.1:3000/demo/
http://127.0.0.1:3000/demo/assets/demo.js
http://127.0.0.1:3000/demo/api/info
http://127.0.0.1:3000/service/healthz
http://127.0.0.1:3000/koa/api/info
http://127.0.0.1:3000/koa/redirect
http://127.0.0.1:3000/koa/stream
http://127.0.0.1:3000/lifecycle/
http://127.0.0.1:3000/lifecycle/api/lifecycle
http://127.0.0.1:3000/ws-demo/
http://127.0.0.1:3000/ws-demo/api/info
ws://<host>/ws-demo/ws
```

`dist/server/embedded.js` is the standard app runtime entrypoint and is required
for discovery. `dist/client/assets/**` is the optional static asset directory
that can be served by Nginx, CDN, object storage, or the host fallback.

Route ownership is intentionally narrow:

```text
/<app>/assets/*  -> dist/client/assets/*
/<app>/*         -> dist/server/embedded.js
```

The server receives the path after the `/<app>` mount point, so
`/demo/api/info` is dispatched as `/api/info` and `/demo/dashboard` is dispatched
as `/dashboard`.

`dist/client/index.html` is not a host fallback artifact. If an app wants to
serve a SPA shell, its `dist/server/embedded.js` should read and return that
HTML. This keeps HTML, API, SSR, redirects, auth callbacks, and ordinary server
routes under the app's own runtime.

Server artifacts should export `createServer(scope)`. The host still accepts
`createApp(scope)`, `default(scope)`, `createApp()`, and the old
`createApi(scope)` export during the v3 transition.

The returned app object must implement `AppInstance` from
`@nocobase/app-server/runtime`: `fetch`, `config`, and optional `websocket`.
NocoBase `Application` implements this contract directly.
App-created resources should be released through
`scope.registerDisposer(name, dispose)`.

The host and App Server share this contract and its `ws`-backed Node adapter
through `@nocobase/app-websocket`. The Host imports App Server types only;
it does not load its runtime module. `management.reloadAppConfig(appId)`
calls the active instance's `config.reload()` under the per-App lifecycle
lock without replacing the runtime. It returns `null` for an inactive App
and does not activate it. Configuration reload errors propagate to the caller. The result's `changedNamespaces` lists namespaces with live changes. Settings that require a restart remain pending in the application. A Host logging policy with an explicit level controls the managed instance's log level.

Managed host startup uses `restoreDeploymentSet` to register installed local
revisions and activate eager Apps asynchronously. Restoration does not download
or extract artifacts, scan revision contents, create Hub deployment records, or prune revisions.
It reads the installed metadata and entrypoint declarations, using the artifact
checksum as the immutable revision fingerprint. Missing
installed revisions require an explicit deployment. Lazy Apps remain inactive.

A caller can opt in to per-deployment preflight results by passing `partial: true` to `restoreDeploymentSet` after checking `describeHost().capabilities?.partialRestore`. The result's `rejected` array identifies each skipped entry by its original index, IDs, and stable error code. Existing Apps referenced by a rejected entry keep their state and scope. Runtime failures still appear in `status.deployments`. Invalid sets or scopes and conflicting revisions are request errors. Stale revisions and exact retries return `accepted: false` with an empty `rejected` array. This option applies to restore only. Callers that omit it keep the original all-or-nothing preflight behavior.

The `lifecycle` fixture is a complete lifecycle example. It registers a
`scope.onBeforeDestroy(...)` hook, registers a `scope.registerDisposer(...)`
cleanup function, and implements the actual `dispose()` logic.

The `ws-demo` fixture exposes a WebSocket clock stream. Its client derives the
public URL from the current page origin, so `ws://<host>/ws-demo/ws` maps to
`/ws` inside the embedded app.

The `koa` fixture adapts a real `koa.callback()` to the host's Fetch contract
through an ephemeral loopback HTTP server. It demonstrates Koa middleware,
request bodies, redirects, cookies, streaming responses, and lifecycle cleanup.
See `fixtures/app-dist/README.md` for the adapter's HTTP-only boundary.

### Managed revision directory

Set `appRevisionsDir` (configuration `host.appRevisionsDir`, environment `APP_REVISIONS_DIR`) to store expanded archives at `<root>/<appId>/<sha256>`. Restore requires installed revision metadata; a missing revision requires deployment again. Application volumes remain separate.

Supervisor callers may set `childOutputDir` to capture stdout/stderr as bounded JSON Lines with retention, independently of terminal forwarding. Host logging uses `logging.file.directory`; neither directory is inferred from the generated Host configuration path.

Successful artifact deployment records the selected checksum in `<appId>/.active-revision` atomically. Standalone rescans and restarts use that revision; a failed candidate leaves the selection unchanged. Managed recovery continues to use the desired deployment set. Manually supplied standalone applications may still place their package directly under `<appId>/`.

## On-demand Apps: idle stop and dormancy

Open WebSockets keep an in-process App alive independently of upgrade handshakes. Idle stop, dormancy and capacity eviction exclude Apps with requests or connections, Apps being started, dedicated Apps and Apps with an explicit `idleTtlMs: 0`. Closing the last socket refreshes the idle clock. Manual stop, replacement and Host rotation can still close connections.

HTTP and WebSocket handshakes returning 401 or 403 do not advance recent access. Other responses refresh access when their handler finishes; requests whose handlers are still running and open WebSockets retain their existing idle protection. Registry handle lookup alone does not refresh access. After idle stop, a background request carrying Authorization or X-API-Key and matching a previous rejection receives 503 with `Retry-After` rather than repeatedly cold-starting the App. Cookie-only and credential-free form submissions are never fingerprinted, so correcting a password does not require a page refresh. This wake guard keeps at most 1024 SHA-256 fingerprints across the Host, without raw credentials or response bodies. It is a wake policy, not cached authentication: the App revalidates requests while running, browser navigation can wake it, changed Authorization/Cookie/API-key headers have a different identity, and explicit startup or a new revision can revalidate. Permission changes using identical credentials may require navigation or explicit startup before the same background request resumes. A Host restart forgets the fingerprints; this does not persist authentication decisions.

For node monitoring, import `sampleNodeMemory()` from `@nocobase/app-host/management` to use the same memory reading as Host admission. It returns `{ totalBytes, availableBytes }`. `totalBytes` is physical memory capped by the effective limit when one exists. `availableBytes` is the memory available before the Host applies its reserve, heap, RSS and cold-start budgets.

In-process cold starts run serially and sample live memory before loading code. Admission requires `heapUsed + appMemoryMb <= heapLimit * targetRatio` and `availableMemory >= appMemoryMb + reserveMb`; an optional `rssBudgetMb` also requires `rss + appMemoryMb <= rssBudgetMb`. These are independent guards: heap is never added to RSS. On Linux with an effective cgroup limit, the Host adds inactive file cache (`inactive_file`, or hierarchical `total_inactive_file` on v1) to Node’s `process.availableMemory()`, capped by the limit and system `MemAvailable`. On v1, the Host also checks the memory controller mount root if the process path is inaccessible inside the container. When native availability is zero, reclaimable cache must first cover any usage above the effective limit, including a v1 soft limit or v2 `memory.high`. The Host reads `memory.usage_in_bytes` (v1) or `memory.current` (v2) from the same directory as `memory.stat`. Missing or invalid usage leaves availability at zero. Active file cache and shared memory receive no credit. Without a limit or readable cgroup statistics, the Host keeps the native estimate capped by system availability (free memory if `MemAvailable` is unavailable). Node's heap limit is not the machine's memory budget. The Host does not force GC during admission. Every later attempt samples again, so transient pressure does not permanently fill capacity. While new revisions are paused for recycling, admission of an unloaded revision does not evict idle Apps; an already loaded revision can still reclaim a safe idle App to satisfy the manual count ceiling.

`host.memoryBudget` defaults to `targetRatio: 0.7`, `appMemoryMb: 320` (headroom for one cold start), `reserveMb: 0` (no extra system/process reserve), `rssBudgetMb: 0` (no separate RSS ceiling), `startupTimeoutMs: 120000` and `maxPendingStarts: 32` (running plus queued cold starts). The 320 MiB startup headroom covers the measured non-first cold-start peaks (284 MiB heap and 293 MiB RSS). The optional system reserve has not been measured on the target server; operators who need to protect the primary Studio process and database can explicitly set `releases.host.memoryBudget.reserveMb`, using the `available` column of `free -m` as a guide. `baseMemoryMb` is accepted but ignored; `memorySlots` is no longer returned. `maxActiveApps` remains an optional manual ceiling on running/starting Apps, never on deployed records. The shared-process memory guards do not govern external services. Existing serving Apps continue answering while cold starts wait or are refused. The bounded startup queue advances after failures and timeouts, and late runtimes are destroyed instead of being published. A timed-out asynchronous initialization may overlap the next start until it settles; the timeout does not forcibly interrupt arbitrary JavaScript. JavaScript initialization cannot be forcibly unloaded; a timed-out load is counted for Host recycling, and a synchronous event-loop hang still requires supervisor intervention.

A managed controller can pause new revision loads while keeping existing traffic and same-revision restarts available, then use `prepareRotation` to atomically reserve an idle Host. The listener leases ingress synchronously before any await and retains the lease through response completion (including streaming/static responses) or an upgrade handshake. Before the maximum wait, rotation refuses outstanding ingress, registry operations and cold starts. After the maximum wait, `drainTimeoutMs` reserves the Host even with active responses: incoming HTTP requests and upgrades get 503 with `Retry-After`, existing responses may finish within the configured drain, and remaining HTTP connections close at its deadline. Registry operations, artifact cleanup and cold starts always prevent reservation. Once reserved, new ingress gets a retryable response and management mutations are refused; the controller can release the reservation if restart fails. Only the configured maximum wait permits disconnecting established WebSocket connections. The management IPC deadline includes the request drain so a full drain cannot be mistaken for an unresponsive Host.

When full, the registry first tries the safe App least recently accessed. An App requested within the last minute is not a candidate even with no request in flight, so a page polling every few seconds keeps its slot and a newcomer is told the Host is full instead of the Host restarting Apps in turn. It rechecks safety under the App lock and never waits on another activation's lock while admitting an App. If no candidate is safe, or the slots remain full after one eviction, activation returns `APP_CAPACITY_EXCEEDED` (503). Navigations receive a capacity explanation page; API calls receive JSON and `Retry-After`. The warning names occupying Apps and their requests, connections, recent use, startup, resident or management-operation reasons. Capacity stops are included in managed Host counters so a supervisor can request rotation. Destroying an App does not promise to unload its modules; no forced GC or repeated eviction loop is used to manufacture memory headroom.

Set `host.evictIdleOnCapacity: false` in the Host configuration, or set `APP_EVICT_IDLE_ON_CAPACITY=false`, to keep idle Apps running when a new start exceeds the memory or active-App limit. The Host refuses that start with `APP_CAPACITY_EXCEEDED`. The default is `true`, which permits capacity eviction as described above. Manual stops, idle expiry (`idleTtlMs`), and dormancy continue to apply.

For a managed Host, its control plane can read the effective `capacityPolicy` from `describeHost()` and replace it with `setCapacityPolicy({ evictIdleOnCapacity })` over the authenticated management connection. The replacement takes effect live and is saved in the Host's `controlDir`, taking precedence over startup configuration on subsequent restarts.

Managed Host status reports `counters.startCapacity` for one additional cold in-process App. The Host compares the required `appMemoryMb` against the smallest of the remaining V8 heap up to `heapLimit × targetRatio`, OS/cgroup available memory after `reserveMb`, and remaining process RSS budget when `rssBudgetMb` is configured. `availableMemoryBytes` is that headroom, clamped to zero and measured before the cold-start budget. Equality admits a start. The App limit counts running runtimes and reserved starts across all scopes. `reason` is `maxActiveApps` when that limit is reached, `memory` when headroom is insufficient or a cold revision is waiting for Host memory recycling, and `null` when it fits.

This snapshot checks admission without reclaiming an idle App. With eviction enabled, an actual start may still make room. Recheck close to the start because capacity can change and the read reserves neither memory nor a slot. The snapshot covers the resource limits; transient startup-queue limits and failures during startup are handled by the start itself.

Every registered App has a lifecycle state the managed status reports per deployment (`lifecycle`): `running` (a runtime serves it), `starting` (one is being activated), `stopped` (no runtime; its expanded release is on disk) and `dormant` (no runtime and no expanded release). Two per-App policies move an App along it, both counted from its last request (or its last activation, or its registration):

- `idleStopMs` (a deployment spec field, stored as the definition's `resourcePolicy.idleTtlMs`) stops the runtime after that long without a request and frees its memory; files, configuration and data stay. `0` never stops it; omitted, the Host-wide `idleTtlMs` applies (5 minutes unless configured).
- `dormantAfterMs` (`resourcePolicy.dormantAfterMs`) makes the App dormant after that long without a request: its runtime is stopped and every expanded revision under `apps/revisions/<appId>/` is removed, while the definition, the deployment status, the configuration and the data volume stay. Only a managed Host honours it, because it needs the artifact reference to prepare the App again. `0` or omitted never makes it dormant.

`activation: 'lazy'` keeps an App stopped when it is deployed or restored; `eager` starts it. Either way a request to a stopped App starts it, and a request to a dormant App first expands its release again from the artifact store (the same content-addressed path, so the definition is unchanged) and then starts it. A static asset request to a dormant App prepares its files without starting it. While an App starts, a browser page request (GET or HEAD, `Accept: text/html`, `Sec-Fetch-Mode: navigate` when sent) waits `activationHoldMs` (1.5 s by default) and is then answered with a small 503 page that says the App is starting (or being prepared again) in English or Chinese and refreshes itself every two seconds; other requests wait `activationWaitMs` (60 s by default) and then get a 503 JSON body with `code: 'APP_STARTING'` and `Retry-After`. WebSocket upgrades wait the same and are refused with 503 when the App is not ready in time. A failed activation answers requests with an error page (or `APP_START_FAILED`) for ten seconds before the next request tries again.

The eviction loop (`evictionIntervalMs`, 60 s by default) stops idle Apps and then makes due Apps dormant. Removing an App's data happens only through an explicit `removeDeployment`. A managed Host records each App's last access, and whether it is dormant together with the definition to register it under, in `apps/revisions/<appId>/.lifecycle.json`: on idle stop, dormancy, preparation and shutdown. A restarted Host restores a dormant App as dormant rather than failing on its missing revision, and keeps counting idle and dormancy time from the recorded access. Changing only `idleStopMs` or `dormantAfterMs` of a running App updates its definition without restarting it.

In-process Apps cannot unload the modules they imported, so memory a stopped runtime leaves behind is not fully reclaimed by stopping it. The status `counters` (`activations`, `idleStops`, `dormancies`, `materializations`, `startupTimeouts`, live `memory` since the Host process started) let a supervisor recycle the Host, as the releases plugin's `restartAfterChurn` does.

```yaml
host:
  evictionIntervalMs: 60000
  activationHoldMs: 1500
  activationWaitMs: 60000
```

## Scopes, operations and backends

The managed management service (`HostManagementService`, over IPC from `AppHostSupervisor.getManagementClient()`) is what a control plane, such as release management, uses to run Apps on a Host. Its v1 calls keep their meaning; these additions are optional, so a caller that never sends them, such as the Hub, sees the Host it always did:

| Addition                                                                                                             | What it does                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scope` on `HostDeploymentSet` and `HostDeploymentSpec` (`HostScope`: `id`, `backend?`, `backendConfig?`, `secret?`) | The set or deployment belongs to one scope, usually a control-plane environment, with its own revision: restoring one scope's set never touches another's Apps, and an App belongs to one scope (`APP_OWNED_BY_OTHER_SCOPE`). Without a scope, a set is the Host-wide v1 set, as before |
| `operationId` on a deployment spec, `getOperation(id, { scope })`                                                    | A deployment runs at most once per operation ID, and its outcome (`running`, `succeeded`, `failed`, `interrupted`) stays readable after either side restarted                                                                                                                           |
| `getStatus({ scope, appIds })`                                                                                       | One scope's or some Apps' part of the status, with `scope: { id, revision }` once the Host holds a set for it; deployments report `scopeId`, `operationId` and `version`                                                                                                                |
| `describeHost()`, `checkScope(scope)`                                                                                | The Host's identity (new per process) and its backends with their capabilities and settings schemas; whether a scope's backend settings and credentials work, before they are saved (`details.invalidSettings` when the settings themselves are wrong)                                  |
| `readAppLogs(appId, query)`, `removeDeployment(appId, { purgeData })`                                                | An App's runtime log; removal that keeps the App's data when asked                                                                                                                                                                                                                      |
| `backend: 'external-service'`, `images`, `hostname` on a deployment spec                                             | The App runs on the scope's external-service backend (below) from its release image, pulled by digest; `hostname` routes a host name to the App (subdomain addresses)                                                                                                                   |

### Backups

For applications that keep their external database in place, pass `filesOnly: true` to both `createBackup` and `restoreBackup`. The App's CLI must support `--files-only` on `backup create`, `verify` and `restore`. This mode copies local Drive files, leaves S3 and OSS objects in place and skips database exports and session checks. The Host records `filesOnly: true` on the backup. Its `complete` flag covers local files only. A full restore rejects this backup before stopping the App. The archive checksum, release, configuration, secrets and stopped-application checks still apply. `restoreBackup` also accepts `filesOnly: true` for a complete backup, such as when an App whose external database kept running is restored on another Host: the Host first runs `backup verify` on the whole archive, which checks its database dumps against the App's databases without writing to them, then `backup restore --files-only`, which restores the local files only and reports each database as `skipped`.

`createBackup(appId, { operationId, scope, offline? })`, `restoreBackup(appId, { operationId, scope, backupId, sha256?, deployment })` and `deleteBackup(appId, backupId, { scope })` back an App up and restore it with the App's own `backup` commands from `@nocobase/app-cli` (`create`, `verify`, `inspect`, `restore`, each with `--json`), run with the App's release, environment, configuration file and storage wherever the App runs: a child process of the Host in the release directory for an in-process App, a backend's `commandRunner` (such as a one-off container) for an external service. A backend that can do this reports `capabilities.backup: true` in `describeHost()`.

- **Create** runs `backup create` (with `--offline` when asked, which requires the App stopped) with the configuration the App runs with now, including any published since it was deployed, then `backup verify` against the App and `backup inspect`, and answers a `HostBackup`: `backupId` (the operation ID), `size`, `sha256`, the `manifest` from inspect, the App's `version` and `artifact` (release checksum or image digest), and `complete`. `complete` is false when the archive does not restore everything by itself: a database kept as an external recovery point or excluded, a disk only referenced, or any limitation the command listed. The Host keeps such an archive; the caller decides whether it may count as a backup.
- **Restore** first checks, while the App still runs, that the backup is `complete` (`BACKUP_INCOMPLETE` otherwise), that the given deployment runs the release the backup was taken with, whether or not it is still offered (`BACKUP_ARTIFACT_MISMATCH` otherwise; for an image release, the digest the backend selects for this machine's platform), that `backup verify` accepts the archive with that release, and that a backup recording the configuration it was taken with (`configSha256`) is restored with a deployment carrying that same configuration, inline or in the file it names (`BACKUP_CONFIG_MISMATCH` otherwise; another revision of the same content is accepted). The deployment's configuration is read once and carried inline from then on, so the checks, the restore command and the App deployed afterwards use the same content even when a named file changes meanwhile. A copy of it is kept as `<appVolumesDir>/<appId>/restores/<operationId>.yml` until the operation ends, and the restored checkpoint records its SHA-256 (never its content): a retry from that checkpoint deploys the App from the copy, also when the backup was deleted or the named file changed, and refuses to start it when the copy is missing (`RESTORE_CONFIG_MISSING`) or holds something else (`BACKUP_CONFIG_MISMATCH`). A restored checkpoint written before the configuration was recorded is retried with the deployment's inline content, and refused with `RESTORE_CONFIG_MISSING` for a deployment that names a file, which may no longer hold what the data was restored with; the App stays stopped with its restored data. These checks run with the deployment's configuration written to a file of their own, so a refusal leaves the App and the configuration it runs with as they were. It then stops the App, forgets a configuration published since (so the same deployment revision does not keep it), writes the deployment's configuration, checks it again, runs `backup restore` with it and deploys that deployment, which reads the same file. A failure from then on leaves the App stopped and fails the operation with the command's error code and its report in `details` (per database, what was rolled back and where a recovery copy was kept); `RESTORE_START_FAILED` means the data was restored but the App did not start.
- Each runs at most once per `operationId` in the scope, like a deployment: asked again, a finished one answers its recorded `result` or error (`getOperation` also has them), a running one is joined, and one a killed Host left `interrupted` runs again. One operation ID names one operation of one App with one set of parameters: a request with an ID that a deployment, backup or restore of another kind or App holds, or a backup or restore asked again with other parameters (another backup, checksum or deployment; the scope's credentials may change), fails with `OPERATION_CONFLICT`. A restore records `checkpoint: 'restored'` once the data is back, so one interrupted after that only deploys the App again and never restores over what the App wrote since; a restore that fails or is cancelled (by cancelling its deployment's operation) after that point keeps the checkpoint and the restore's report in `result`, and one that fails before it has neither. A cancelled restore answers `DEPLOYMENT_CANCELLED` when asked again. The command never outlives its Host. Backups and restores of one App run one at a time.
- Archives stay on the Host: under `<appVolumesDir>/<appId>/backups/` for in-process Apps, outside the App's storage so a backup never holds the previous ones, and in the backend's own place for an external service. The Host records each backup beside them, with where the backend wrote it, so that **delete** removes the archive also after the App was removed with its data kept, and keeps the record when it cannot; callers keep the `HostBackup` and refer to it by ID.
- A release built without the backup commands fails with `BACKUP_COMMAND_UNAVAILABLE`, an App the Host does not run with `APP_NOT_FOUND`, an unknown backup with `BACKUP_NOT_FOUND`, and a backend that cannot back up with `BACKUP_UNSUPPORTED`. PostgreSQL, MySQL and MariaDB need their client tools (`pg_dump`, `pg_restore`, `psql`; `mysql`, `mysqldump`; `mariadb`, `mariadb-dump`) where the command runs: on the Host machine's `PATH` (or the App's `backup.tools` configuration) for in-process Apps; the application templates' images include them, for amd64 and arm64.

`removeDeploymentKeepingBackups(appId, { scope })` removes the App and its business data and leaves its backup archives and records in place. Pass the App's original scope for external-service Apps so the backend can resolve resources after a Host restart. A backend that supports this removal reports `capabilities.keepBackupsOnPurge: true`. The request fails with `BACKUP_RETENTION_UNSUPPORTED` before removing anything when the backend cannot keep backups. Use `deleteBackup` by ID to expire each retained backup.

A managed Host keeps its operation log in `host.controlDir` (`APP_HOST_CONTROL_DIR`; `control/` next to the revisions directory by default): one JSON file per operation under `operations/<scopeId>/`, finished results kept 30 days, at most 500 per scope. On start it waits up to 45 seconds for a previous Host that still holds the log, then records what that Host left running as interrupted. When it is told to stop, or its supervisor goes away, it closes its listener at once, lets deployments under way finish and record their outcome (up to 25 seconds, refusing new ones with `HOST_DRAINING`), and then stops its Apps.

### Publishing configuration

`publishAppConfig(appId, content, { revision?, mode? })` replaces a running App's deployment configuration file and has the App reload it, without a deployment. `describeHost().capabilities.configPublish` is `2` on a Host that does it as follows; a caller that finds no such capability deploys instead.

1. It is queued with the App's deployments, starts, stops and restarts, and answers a result rather than an error for every refusal; none of them changes the file or the running App. `APP_NOT_RUNNING`: the App does not run. `CONFIG_NOT_HOST_MANAGED`: its configuration file is not one the Host wrote (`<appVolumesDir>/<appId>/configs/config.<revision>.yml`). `REVISION_NOT_NEWER`: `revision` is older than the App's, or the same with other content. Revisions compare as numbers when both are whole numbers, otherwise as strings.
2. The content is written to a file of its own under `<appVolumesDir>/<appId>/preflight/` and checked by the App's `config.preview()`: what would be invalid, and which paths would take effect at once, wait for a restart or are overridden by the configuration store or the environment. `CONFIG_INVALID` carries the issues: each one's path and level with a fixed message (`The value is not valid`), because a validator's own message may quote the value it refused. With `mode: 'live-only'`, a change that needs a restart is refused with `CONFIG_REQUIRES_RESTART` and the paths; with `mode: 'any'` (the default) it is published and waits for a restart.
3. The current file is kept as `<file>.bak.<previous revision>` (`<file>.bak.<previous revision>-<n>` when a backup of that revision exists; the newest three are kept) and the new content replaces it in place, under the same name, so the running App reloads the file it was started with.
4. `<appRevisionsDir>/<appId>/config-published.json` records the published `revision`, the file's `sha256`, its path, `publishedAt` and the deployment revision the file is named after (`baseSpecRevision`). The file name no longer says which configuration the App runs; this record does.
5. When the reload fails or answers any errors, or the record cannot be written, the previous file is put back and reloaded and the result is `CONFIG_PUBLISH_FAILED`. If the file cannot be put back, or the App cannot reload it, the App's deployment status has `needsAttention: true` and `errorCode: 'CONFIG_ROLLBACK_FAILED'` until it is deployed or restarted.

The same content again is answered `ok` with nothing applied and nothing written; a newer revision of the same content only moves the record forward. A successful result has `revision`, `applied`, `pendingRestart`, `pendingRestartAll`, `shadowed` and, for older callers, `changedNamespaces`. A call without options is checked the same way as `mode: 'any'`; without a `revision` the App keeps the revision it had, which the record and the result name, so an older revision is still refused afterwards. An App whose `preview()` does not classify changes (a release from before it did) is still checked for errors, and refused in `live-only` mode before anything is written. An App whose release cannot preview configuration is refused with `CONFIG_REQUIRES_RESTART` in either mode before anything is written, so the caller deploys instead.

Only the in-process backend reloads configuration in place (`liveConfigReload: true` in its capabilities). On a backend without it, such as Docker, `live-only` is refused with `CONFIG_REQUIRES_RESTART`, and `any` copies the file into the service and restarts it (`applied: ['*']`, `restarted: true`).

A deployment of the same revision keeps a published file that still matches its record, so a restarted Host given the deployments it ran keeps the configuration published last, and a backup (`createBackup`) runs with a copy of it taken together with its revision, recorded as `configRevision` and `configSha256`, so a publish while the backup runs changes neither. A deployment of another revision writes its own file and removes the published one, its record and its backups. When the deployment's revision is older than the published one, the Host logs `CONFIG_REVISION_REGRESSION` and uses the deployment. A file changed by hand no longer matches the record and is written over by the next deployment of the App. A deployment that fails to start leaves a published file it kept in place, so the next one still finds it.

`getAppConfigStatus(appId)` (`capabilities.configStatus`) answers, without values, the backend and whether it reloads in place, the last publish, the App's store revision, the SHA-256 of its configuration file, the paths waiting for a restart, the deployment paths the store or the environment overrides (`shadowedDeploymentPaths`), ignored store entries (`orphans`) and configuration errors (path and a fixed reason); null when the App does not run. On a backend without live reload it answers the backend and the last publish only.

`restartApp(appId, { reason })` restarts a running App and logs the reason (`capabilities.appRestart`). An in-process App can ask for it itself: its scope's `restartOrchestrator.restart({ scope, reason, paths })` answers `{ accepted: true }` at once and the Host restarts the App afterwards. Apps on other backends get no `restartOrchestrator`.

### External-service backends

An activation backend of kind `external-service` (`ServiceBackend`, exported by `@nocobase/app-host`) runs each App as a service of its own, such as a container, instead of loading it into the Host process. The registry activates, stops and retires its runtimes like any other backend's, so on-demand start, the idle stop and dormancy work the same, and the Host listener forwards the App's HTTP and WebSocket traffic to the service (`ActiveAppHandle.forward`, `forwardUpgrade`). A backend may replace a running App start-first (`replacement: 'start-first'`): the new runtime starts while the old one serves, and requests switch once it is ready. When the Host stops, such services keep running (`detach`) and the next Host adopts them (`inspect`).

Settings and credentials belong to a scope: the Host binds each scope it is told about to its backend (`bindScope`), and an App's definition names only its scope, so credentials never enter a definition. Pass backends to `createAppHost({ backends })` or `runAppHostCli({ backends })`, a function of the Host's logger and its `host.backends.<name>` settings. A backend that holds platform credentials, such as a Docker socket, must not share a process with untrusted App code: a Host refuses to offer one beside the in-process backend unless `trustedApps` (`host.trustedApps`) says every in-process App is trusted, which a Host that runs code under preview must never set. Run such a backend in a Host of its own, as `@nocobase/app-host-docker` does.

### Managed memory rotation

The management export provides `HostRotationPolicy`, `HostRotationStatus`, `rotationTiming`, `sampleRotationPressure` and `rotationLimit`. Rotation is opt-in per node. A scoped status includes the process `hostId` and a count of loaded in-process revision identities with no active runtime. This count indicates possible savings, without measuring retained bytes. A controller samples the same generation three times at least ten seconds apart and rechecks memory admission immediately before draining. An application count limit alone never qualifies.

Serialize maintenance with business writes and retain the operation ID and start timestamps across controller restarts. Wait up to five minutes for idle ingress, then call `prepareRotation({ ignoreConnections: true, drainTimeoutMs: 30000 })`. Busy management operations still take precedence. A successful reservation rejects requests with 503 and Retry-After. Cancel with `{ resume: true, clearPause: true }` to allow new revisions again. Legacy resume keeps the revision pause. Restart only an owned child after confirmed exit. Use scoped partial restore with `rotationRecovery: true` for recovery and targeted retries. It preserves omitted applications and prevents capacity eviction. Refresh committed intent for each attempt. Retry temporary failures after 30 seconds and two minutes, then request intervention. Allow at most two rotations per hour at least 15 minutes apart. Pause on persistent capacity shortage.
