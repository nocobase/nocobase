# @nocobase/jobs

## 3.0.0-beta.5

### Patch Changes

- 3aa7d9f: Keep daily demo resets running after application restarts and allow a schedule executor opened for cleanup to start consuming jobs on a later setup call.

## 3.0.0-beta.4

### Patch Changes

- f5a6c74: Remove obsolete Scheduler 1.x rules before consumption so missed schedules no longer log missing-handler errors after an upgrade.

## 3.0.0-beta.3

### Patch Changes

- eac8722: Release resources after failed startup or delivery, validate persisted job ownership, and handle long timer delays safely.

## 3.0.0-beta.2

### Minor Changes

- f45dcee: Support one-off schedule runs, overlap protection, queue counts and optional schedule management through the shared jobs service.

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [cf23bfe]
  - @nocobase/worker-thread@3.0.0-beta.1

## 3.0.0-beta.0

## 1.0.0-beta.9

### Minor Changes

- 79dccfb: Add `createWorker` to the jobs service to run CPU-heavy jobs in Node.js worker threads. Declare an ordinary job as a `WorkerJob` subclass or a schedule job as a `WorkerScheduleJob` object from `@nocobase/jobs/worker`; `await jobs.createWorker<typeof Declaration>(moduleUrl, { rpc })` returns a job class or schedule job for the existing executors, and each execution runs in a new worker thread that can call main-thread methods supplied with `createWorkerRpc`. `mode: 'native'` adapts any `new Worker` entry built with `defineWorker` from `@nocobase/worker-thread`.

### Patch Changes

- Updated dependencies [c54e4d8]
  - @nocobase/worker-thread@0.1.0-beta.1

## 1.0.0-beta.8

### Patch Changes

- 28a7606: Expose configured memory backend persistence paths so application backups can exclude runtime state.

## 1.0.0-beta.7

### Minor Changes

- a6b9b74: Add the read-only Cluster and distributed settings page and `GET /api/distributed/status`, which show the backend each shared service selected on the answering instance, whether it is shared between instances, and what must change before running several instances, with server and client extension points. Caching, concurrency, Jobs, Queue and Realtime gain a read-only `describe()` and let an adapter declare `sharing: 'local' | 'shared'` when it registers. The file plugin reports the file collections stored on a local disk. Both application templates register the plugin.

## 1.0.0-beta.6

### Minor Changes

- bb1dff2: **Breaking configuration migration:** Concurrency, Jobs and Queue now declare named configurations under `backends`, with `default` selecting a name in that map. Move all direct entries into `backends` in both YAML and application-owned configuration factories. Legacy, unknown and mixed top-level fields are rejected even when unused; Queue no longer ignores `connections`, `worker`, `jobs` or invalid defaults with a Memory fallback. Preserve existing adapter names, connections, namespaces, persistence paths and business resource names; no Redis data migration is required.

## 1.0.0-beta.5

### Major Changes

- a0b4568: **Breaking:** Move ordinary and recurring Redis Jobs out of the open-source runtime into the commercial `@nocobase/app-plugin-jobs-redis` Server plugin. Redis deployments must install and register a compatible plugin on every producer and consumer as part of the framework upgrade; selecting an unregistered backend now fails explicitly instead of falling back to Memory. Move Redis-specific type imports from `@nocobase/jobs` to `@nocobase/app-plugin-jobs-redis/config`.

  Add application-owned, paired backend registration through `jobExecutorServiceToken`'s `registerImplementation(name, implementation)` and public `JobsImplementation` contracts from `@nocobase/jobs`, without a separate registry token. Keep the existing Jobs service token, lazy executors and Memory behavior. Registration opens no resources and is not frozen by boot or executor startup. Services require no setup; configuration and missing implementations are validated when an executor is requested, and consumers still own executor startup. Default and Examples templates now declare only Memory. Preserve existing Redis connection, namespace, scopes and job identities; no database or Redis data migration is required. Queue Redis is unchanged.

  Existing YAML overrides that relied on template defaults must explicitly declare `adapter: redis` for each Redis Jobs configuration; `connection` alone no longer selects Redis. Updated template examples document the commercial Server plugin installation and registration prerequisite.

  Selected configurations with missing, empty or non-string adapters are rejected instead of silently using Memory.

  Release the framework first and verify its exact version is downloadable from the customer registry before pinning and releasing the compatible commercial plugin. Redis users must wait through any publication gap and upgrade the framework and plugin together.

## 0.1.0-beta.4

### Patch Changes

- 7f36872: Add a public, idempotent Scheduler drain boundary that waits for in-flight reconciliation, executor shutdown, event records, and accepted completion reports before releasing subscriptions. Preserve shutdown failures after remaining work settles, including queued Jobs event delivery when backend close fails.

## 0.1.0-beta.3

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.1.0-beta.2

### Patch Changes

- a859ba1: Stop the in-memory schedule adapter from crashing the process with `CronError: WARNING: Date in past. Will never be fired.` Each planned firing now waits on a plain timer that re-checks the clock when it wakes, instead of a one-shot `cron` job whose timer could throw uncaught when it woke a moment before its own deadline but after the planned time. A firing still never starts before its planned time, and the `cron` dependency is removed.
- e77641b: Point plugin guidance at `@nocobase/jobs` for background work, and at the rebuilt `@nocobase/queue` only for what jobs cannot do

  The Scheduler Skill now hands a target's lengthy work to a `JobExecutor` owned by the target's Provider, with the occurrence's own execution record as the reference, so a repeated start of the same occurrence returns the same reference; the job decides and reports its terminal outcome itself, because it cannot tell which executor attempt is the last. Recurring work without administrator visibility goes to a `ScheduleExecutor`, and only a one-time delay goes to a queue. Its description of Scheduler's own backend now names the jobs service and `scheduler.jobs` instead of the removed `queue.queues.schedule` connection. The Notification Skill's diagnostics check the jobs configuration Deliveries run on instead of a queue manager.

  The plugins' `AGENTS.md` list `@nocobase/queue` as a host-owned contract rather than a job registry. The jobs README states that background work goes there by default, the i18n Skill speaks of background jobs rather than queue jobs, and the departments example no longer composes the removed `QueueProvider` in its tests.

## 0.1.0-beta.1

### Minor Changes

- 3d44c4c: Add one-off `JobExecutor` tasks alongside recurring `ScheduleExecutor` rules through the existing application jobs provider and service token. Jobs declare an own stable static `jobName`, accept only payload in their constructors, and reconstruct a fresh instance for every attempt from a strict JSON snapshot. Consumers register classes before setup; producer-only executors use `setup({ consume: false })`.

  Identify ordinary tasks by connection or storage path, namespace and scope, like Schedule, so renaming a configuration key or replacing the built-in default with `jobs.default: memory` keeps pending tasks; they use Redis queues and pending-only memory snapshots separate from Schedule's. Report local attempt events, including `JobProgress` for the 0–100 progress a handler reports through `reportProgress` (stored as BullMQ job progress on Redis), preserve explicitly interrupted work for recovery, and complete successful handlers even when shutdown has aborted their signal. Memory persistence remains setup-read and shutdown-write, so forced exits can lose new tasks or replay work completed since the last snapshot.

  Rename the shared configuration and service types from `Schedule*` to `Jobs*`, because they configure ordinary and recurring executors alike: `ScheduleConfig` is now `JobsConfig`, and `ScheduleAdapterConfig`, `RedisScheduleAdapterConfig`, `MemoryScheduleAdapterConfig`, `ScheduleRedisConnectionOptions`, `ScheduleRetentionPolicy`, `ScheduleLogger` and `ScheduleFallbackEvent` are now `JobsAdapterConfig`, `RedisJobsAdapterConfig`, `MemoryJobsAdapterConfig`, `JobsRedisConnectionOptions`, `JobsRetentionPolicy`, `JobsLogger` and `JobsFallbackEvent`. The old names are removed, so code importing them from `@nocobase/jobs` must switch to the new ones. Shared error messages now say "jobs" instead of "schedule". Types specific to recurring rules, such as `ScheduleExecutor` and `ScheduleJob`, keep their names.

  Document ordinary and recurring executor ownership in app-server and update application-development guidance to distinguish payload-only tasks from the unchanged queue-job and Scheduler APIs.

## 0.1.0-beta.0

### Minor Changes

- aeff80a: Add `@nocobase/jobs`, persistent recurring jobs with one executor per consumer, and compose it under `@nocobase/app-server/jobs`

  `createJobExecutorService(config, { appName, storagePath, logger, onFallback })` hands out executors by scope and configuration key; an executor's concurrency, attempts and retention are those of its configuration. An executor stores each job's rule in a backend and runs its handler when the rule fires: `addJob(job, registerOnly?)` skips the write when the rule, payload and execution settings are unchanged, passes `immediately` only for a new job, and registers the handler alone with `registerOnly`; `removeJob` keeps the handler; `subscribe` reports the firings this instance ran, with `jobId`, `scheduledAt`, `runAt` and `nextRunAt`; a firing whose job has no handler fails once as `handler-not-registered`. Two adapters implement it. `redis` uses BullMQ 6.3.6 job schedulers through their public API only and runs each firing on exactly one instance. `memory` keeps rules, next firings and counts in the process, reads them from a versioned state file under `persistence.path` at setup and overwrites that file whole at shutdown; it serves one process, and one that ends without shutting down loses what changed since it started. A firing missed while the process was stopped runs once after it starts again.

  `@nocobase/app-server/jobs` exports `jobExecutorServiceToken`, `JobExecutorServiceProvider` and `AppJobsConfig`. The provider reads the `jobs` section, defaults `namespace` to the application name and the built-in memory configuration to `storage/jobs`, reports a fallback to that configuration outside `develop` and `development` (pass `{ nodeEnv }` when adding it), and shuts down executors their owners left running. `@nocobase/app-server` declares `@nocobase/jobs` as a peer; applications provide it.

## 0.0.1

### Patch Changes

- Initial release.
