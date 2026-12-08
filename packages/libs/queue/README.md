# @nocobase/queue

Application queues for NocoBase: producers publish JSON messages on channels, consumers handle them, and managers control queues. The application owns one `QueueService`, with built-in Memory and explicitly registered backend implementations. Redis/BullMQ is provided by the commercial Server-only `@nocobase/app-plugin-queue-redis`, not by this package.

| `adapter`  | Implementation                                                                        | Deployment                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `redis`    | Commercial `@nocobase/app-plugin-queue-redis` (explicit Server registration required) | Multiple instances compete for shared jobs                                                                      |
| `inMemory` | `InMemoryQueueService`, in process memory, with a state file per queue                | One process; unfinished jobs are written at a clean shutdown, and everything since start is lost on a hard kill |

The package holds no module-level service or registry and reads neither application settings nor the process environment. Applications compose it through `@nocobase/app-server/queue`, which supplies the application name, the storage directory and the logger; plugins resolve the application's service from `queueServiceToken` and never create one of their own.

## Queue or jobs

Background work belongs to `@nocobase/jobs` by default: a `JobExecutor` for one-off tasks that run outside the request and retry on failure, a `ScheduleExecutor` for recurring rules, and the Scheduler plugin when administrators should see and control a recurring task. Most of what the former `@nocobase/queue` Job classes did is a `JobExecutor` job now.

Use a queue only for what the executors do not have: a delay before a job may start, a priority, a job ID that deduplicates, a batch prepared and written as a whole, a global rate limit, cancelling a job that is running, or several handlers consuming each message, with `withChannel()` picking the channels each one handles. `Job` classes, `server/jobs` discovery and the `queue: { jobs }` plugin field belong to the former queue design and are not part of this package.

## Composing it in an application

The application templates already do this. `server/app.ts` adds the provider before the plugins that use it, passing the environment so the fallback warning stays quiet in development:

```ts
import { QueueServiceProvider } from '@nocobase/app-server/queue';

app.addServiceProvider(QueueServiceProvider, {
  nodeEnv: runtime.env.NODE_ENV,
});
```

`server/config/queue.ts` declares the configurations queues can select, and `server/config/index.ts` adds it to `defaultAppConfigs`:

```ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { AppQueueConfig } from '@nocobase/app-server/queue';

const queue: AppConfigFactory<AppQueueConfig> = defineAppConfig(
  ({ paths }) => ({
    backends: {
      memory: {
        adapter: 'inMemory',
        persistence: { path: paths.storage('queue') },
      },
    },
  }),
);

export default queue;
```

## Configuring it

Only `default` and `backends` are accepted at the section root. Move every legacy direct entry into `backends`, including unused entries, and update application-owned TypeScript factories as well as YAML. Mixed formats are rejected after merging defaults; backend declarations alone do not select one. Keep adapter names, connection destinations, namespaces, business names and persistence paths unchanged; no data migration is required.

The `queue` section has the same shape as `jobs`: `default` names one key in the `backends` map, whose entries are complete configurations. Keys never inherit from each other, and the section declares configurations, not queues: `queue.producer('reports')` creates the `reports` queue on the default key without any key mentioning it.

A queue's key is chosen when its first entry point is obtained: the `configKey` argument when that key exists, otherwise the key `queue.default` names, otherwise the built-in memory configuration `{ adapter: 'inMemory' }` with its state files under `storage/queue`. A queue stays bound to that key within the service, and asking for it under a key that resolves differently throws. Outside development the built-in configuration is reported once as a warning; set `queue.default: memory` to choose it explicitly and silence the report, or `queue.default: redis` to share queues across instances.

```yaml
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: crm # Defaults to the application name.
      concurrency: 4
      rateLimit: { max: 10, duration: 1000 }
      attempts: 3
      backoff: { type: exponential, delay: 1000 }
```

| Field                                      | Default                              | Meaning                                                                                                              |
| ------------------------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `adapter`                                  | required                             | `inMemory` for the in-process queue, `redis` for BullMQ                                                              |
| `connection`, `queueBackend`               | backend-defined                      | Backend-owned connection and selector; Memory accepts neither. Redis configuration belongs to the commercial plugin. |
| `persistence.path`                         | `storage/queue`                      | `inMemory` only: the directory of the state files                                                                    |
| `namespace`                                | the application name                 | Isolates applications sharing a backend                                                                              |
| `concurrency`                              | `1`                                  | Jobs of one queue this instance runs at once                                                                         |
| `rateLimit`                                | untouched                            | `{ max, duration }` starts per window across every instance of one physical queue; `null` removes a stored limit     |
| `attempts`, `backoff`                      | `1`, none                            | Tries per job and the retry delay; only BullMQ's `fixed` and `exponential` strategies are accepted                   |
| `removeOnComplete`, `removeOnFail`         | `{ count: 1000 }`, `{ age: 604800 }` | How many finished jobs are kept; `age` is in seconds                                                                 |
| `jobIdProducer`                            | none                                 | `(queue, channel, message) => string`; code configuration only                                                       |
| `setupTimeoutMs`                           | `10000`                              | Initialization budget of each queue                                                                                  |
| `shutdownTimeoutMs`, `cancellationGraceMs` | `30000`, `5000`                      | Wait for running jobs at shutdown, then send the shutdown signal and wait this much longer                           |

Legacy top-level entries, unknown top-level fields, and mixed old/new configurations are errors even when unselected or without `default`. The historical `connections`/`worker`/`jobs` normalization and warning-only Memory fallback have been removed: migrate to `queue.backends.<name>` and preserve the default name. An invalid or nonexistent default target fails rather than selecting Memory.

The namespace and the logical queue name identify a physical queue; the configuration key does not. Renaming a key or re-pointing `default` keeps reaching the same jobs as long as the backend, the connection target and the namespace stay the same. `appName` is not unique across deployments, so deployments sharing a Redis set distinct namespaces.

## Using it in a plugin

A plugin registers handlers in `boot()`, publishes once the service is set up, and waits for its handlers to unregister before releasing what they use:

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';

export class EmailConsumerProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'email-consumer';
  private unregister: UnregisterHandler | undefined;

  public override boot(): void {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('email').consume(
      withChannel('send', async (_channel, message, signal) => {
        await sendEmail(message, signal);
      }),
    );
  }

  public override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}

// After setup, for example in a route handler:
await queue.producer('email').publish('send', { to: 'user@example.com' });
```

A plugin can obtain entry points in `register()` before a backend implementation is registered. Entry points bind the logical queue and configuration key; implementation selection waits until setup. Register handlers and configure managers in `boot()`, and publish only after host start.

## Implementing a backend

A backend Provider resolves the host's `queueServiceToken` in `register()` and calls `registerImplementation(adapter, implementation)`. Names are unique per service; `inMemory` cannot be replaced, and setup freezes registration. `validateConfig(ResolvedQueueConfig)` checks backend options synchronously without network access; `createRuntime(QueueRuntimeContext)` returns resources owned and closed by the host. Runtime, prepared-job, resolved-option and dispatch result types are public exports. Only the dispatch capability is passed to the backend, not the concrete handler registry. Registration must not connect, start workers or call setup.

The final OSS API has neither `registerBackend()` nor `redisQueueIdentity`. Migrate BullMQ factories and identity imports to `@nocobase/app-plugin-queue-redis/server`; do not reimplement Redis as an OSS compatibility bridge.

## Publishing

`publish(channel, message, options?)` and `publishMany([{ channel, message }], options?)` return `{ jobId }` once the backend accepted the job, not once it ran. The channel becomes BullMQ's `job.name`.

- **Messages** follow BullMQ's JSON rule: a top-level `undefined` becomes `{}`, a `Date` becomes its ISO string, and cycles, BigInt and roots with no JSON form are rejected. The message is serialized once, when published; BullMQ stores `{ version: 1, payload }` with the JSON text as `payload`, and a job without that envelope fails without a retry.
- **Options** are `priority`, `delay` in milliseconds, `attempts`, `backoff`, `removeOnComplete`, `removeOnFail` and `jobIdProducer`. They override `manager.configure()`, which overrides the configuration key, which overrides the built-in defaults. Jobs without a priority run first; prioritized ones follow, lowest number first.
- **Job IDs** come from the `jobIdProducer`, or from the backend when there is none. BullMQ's rules apply to custom IDs: no integers, and no `:` unless the ID has exactly three parts. Publishing an ID that still exists adds nothing and returns that ID; once the job has been removed from the history, the same ID can be published again. It is deduplication, not a permanent idempotency guarantee.
- **Batches** are prepared entirely — serialization, options and IDs — before anything is written, so a preparation failure writes nothing. `InMemoryQueueService` then writes the batch at once. BullMQ's Redis backend writes a batch in a pipeline, which a server error or a lost connection can leave partly written; retry a batch with stable job IDs.
- **Budget**: one publish, including a queue's lazy initialization, has 10 seconds. A timeout does not mean nothing was written.

## Consuming

`consume(handler)` adds a handler and returns the function that removes it. On each job, the queue takes a snapshot of its handlers and runs all of them in parallel, each with its own copy of the message, then settles the job: it completes when every handler succeeded and fails when any failed, in which case every handler runs again on the retry. Handlers must be idempotent and must not depend on each other's order. A handler that skips a channel returns normally; a job every handler skipped completes.

Unregistering keeps the handler out of new snapshots and resolves once its calls already in a snapshot have settled. Never await a handler's own unregistration inside the handler: it waits for itself. When the last handler leaves, this instance stops taking the queue's jobs, and a job taken in that moment returns to waiting; registering again resumes. Other instances keep consuming a shared queue, and jobs published while a plugin is shutting down may be completed by the handlers still registered.

One queue has one backend consumer per service, and `concurrency` counts the messages it can dispatch at once. Instances sharing a queue compete for its jobs rather than each running every job.

### Running CPU-intensive handlers in Worker threads

`queue.createWorker(entry, options?)` returns a regular `ConsumeHandler` for `consume()`. Registration is synchronous. Each matching invocation, including a retry, starts one Worker. A queue with concurrency 4 and two matching Worker handlers can run eight threads. Memory and Redis use the same adapter.

The default mode loads a module's default export when the job runs. Export an async consume function and declare only the positional arguments it uses. The fourth argument is the shared `WorkerContext<THost>`. Its signal is also the third argument, and its `host` exposes the configured methods through `RemoteApi<THost>`.

```ts
// report-consumer.ts
import type { WorkerConsumeHandler } from '@nocobase/queue';
import type { createReportHost } from './report-host.js';

const consume: WorkerConsumeHandler<
  { projectId: number },
  ReturnType<typeof createReportHost>
> = async (_channel, { projectId }, signal, { host }) => {
  const rows = await host.reports.loadRows(projectId);
  signal.throwIfAborted();
  await host.results.save(projectId, calculate(rows));
};

export default consume;
```

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import { createWorkerRpc } from '@nocobase/worker-thread';

import type reportConsumer from './report-consumer.js';
import { createReportHost } from './report-host.js';

const queue = app.container.resolve(queueServiceToken);
const rpc = createWorkerRpc(createReportHost(app));
const handler = queue.createWorker<typeof reportConsumer>(
  new URL('./report-consumer.js', import.meta.url),
  { rpc },
);
const unregister = queue
  .consumer('reports')
  .consume(withChannel('generate', handler));

// After queue setup:
await queue.producer('reports').publish('generate', { projectId: 42 });
// During plugin shutdown, await unregister() to join in-flight calls.
```

Use the Worker file's actual runtime extension, such as `.js` in a TypeScript build. In module mode, pass an absolute or working-directory-relative filename, or a file or data URL object. The application package that calls `createWorkerRpc` declares `@nocobase/worker-thread` as a dependency. The app composes its own host callbacks and namespaces. Each execution has a separate RPC connection.

Pass the default export's type to `createWorker<typeof reportConsumer>()` so TypeScript can check the message and the host methods the consumer declares. The RPC configuration can expose extra methods. For each required method it must accept the worker's arguments and return a compatible value, either directly or through a promise. A consumer that needs no host methods can omit `rpc`, including when it leaves out the Worker context argument. Native entries keep the message type as their generic parameter and define their host type in `defineWorker()`.

Run the [complete RPC example](./examples/with-rpc.ts) from this checkout with Node.js 24 or later:

```sh
node --import tsx packages/libs/queue/examples/with-rpc.ts
```

#### Native Worker entries

Pass `mode: 'native'` to use a Node.js Worker entry directly. The entry calls `defineWorker` at the top level and receives the same queue input and Worker context. It may import and invoke the same consumer function.

```ts
// report-worker.ts
import type { QueueWorkerTask } from '@nocobase/queue';
import { defineWorker } from '@nocobase/worker-thread/worker';

import consume from './report-consumer.js';
import type { createReportHost } from './report-host.js';

defineWorker<
  QueueWorkerTask<{ projectId: number }>,
  void,
  ReturnType<typeof createReportHost>
>(({ channel, message }, context) =>
  consume(channel, message, context.signal, context),
);
```

```ts
const handler = queue.createWorker<{ projectId: number }>(
  new URL('./report-worker.js', import.meta.url),
  { mode: 'native', rpc },
);
```

- **Entry** in native mode accepts the [Node.js Worker constructor](https://nodejs.org/docs/latest-v24.x/api/worker_threads.html#new-workerfilename-options) forms, including file paths, file and data URL objects, and source text with `workerOptions: { eval: true }`. Select trusted server-owned entries and options.
- **Native data and transfers** keep their Node.js behavior in both modes. Reuse a plain options object for cloneable configuration. Use `workerOptions(channel, message)` for a fresh `workerData` and `transferList` on each invocation when transferring buffers or ports.
- **Task data** is the channel and the message after the queue's JSON round trip. It travels separately from native `workerData`. RPC arguments and results use structured clone. Await RPC writes and other required effects before returning. Queue ignores return values. An invalid export, startup failure, or thrown error fails the invocation.
- **Cancellation and cleanup** use the Queue signal to terminate a Worker immediately, including during a CPU loop. The handler waits for thread exit. Manager cancellation fails the message without retry. At shutdown, Queue waits for its configured shutdown period before stopping the Worker and returns interrupted messages to waiting. A result already accepted before shutdown stays complete while the Worker exits.
- **Host side effects** can continue after the RPC connection closes. Use explicit cancellation for host operations that support it, and make retried writes idempotent.

## Managing a queue

`manager(queue)` returns:

- `configure({ concurrency, attempts, backoff, removeOnComplete, removeOnFail, jobIdProducer, rateLimit })` changes this instance's settings. Before `setup()` it changes what the queue opens with; afterwards it resolves once the change applies. Calls on one queue run in order, invalid input changes nothing, and the backend's rate limit is written after the local settings, so a failure there leaves the local change in place. Job defaults apply to jobs published afterwards.
- `drain({ delayed })` removes waiting jobs, and delayed ones with `delayed: true`, from the physical queue — for every instance sharing it. Running jobs and the history are untouched.
- `cancelJob(jobId, reason?)` and `cancelAllJobs(reason?)` abort the signal of jobs this instance is running. A cancelled job fails without a retry, even if its handler ignores the signal and returns. Jobs running on other instances, and waiting jobs, are not affected.

## Setup and shutdown

`setup()` freezes implementation registration and validates every configuration's common structure/options. Every registered implementation validates all its configurations, including unused ones, without connecting. A missing implementation fails when selected by `queue.default` or a queue; an unused declaration only warns that backend validation is deferred. No selected Redis configuration falls back to Memory. Setup opens all requested queues before starting consumption and releases resources on failure. A later lazy queue failure does not poison other queues and can be retried. Per-queue initialization has an independent `setupTimeoutMs` budget; a caller's publish timeout does not cancel shared initialization. Failed or late initialization is closed, including a final cleanup after it settles.

`shutdown()` is idempotent. For each queue it stops taking jobs and waits `shutdownTimeoutMs` for running jobs, then sends the shutdown signal and waits `cancellationGraceMs`. The shutdown signal is not a cancellation: a job whose handlers stop on it returns to waiting without spending an attempt. Handlers can still publish while running jobs finish; new publishes are then refused, accepted ones settle, and the queue is closed. A handler still running after the grace period makes `shutdown()` reject: closing a connection does not stop code. On BullMQ, such a job is recovered by lock expiry and stalled detection.

## The inMemory implementation

`InMemoryQueueService` keeps each queue in process memory and implements the same contract without BullMQ: serialization round trips, whole-batch writes, concurrency, the rate limit, delays, priorities, retries with backoff, job ID deduplication, cancellation and shutdown. Queues of different services never share jobs, even with the same namespace and name.

Each queue reads `<persistence.path>/queue.<base64url(JSON.stringify([namespace, queue]))>.state.json` when it initializes and replaces it through a synced temporary file at shutdown. It records waiting jobs, delayed jobs with their due time, and jobs the shutdown interrupted, which do not count as failures. The history is kept in memory only, so a finished job's ID can be published again after a restart. A file that fails validation stops the queue from initializing and is never overwritten. The file is not locked: one process owns it, so processes of one application, or different applications, must not share a `persistence.path` with the same namespace and queue. A process killed without shutting down loses every change since it started, and jobs completed since then run again.

## Redis migration

Install and explicitly register `@nocobase/app-plugin-queue-redis/server` in the application's Server plugin composition. Its `./config` entry supplies typed Redis queue configuration; merge it into the existing `queue` section. The OSS template deliberately declares Memory only and never imports the commercial package. Existing unselected Redis declarations do not require the plugin until selected.

Keep the Redis connection target, namespace, logical queue names and BullMQ version unchanged. Do not drain, rename or recreate historical queues. Redis identity/envelope and global rate-limit rules are owned by the commercial plugin. Rollback requires a compatible OSS/plugin/composition set; uninstalling the plugin alone on this final OSS version cannot restore Redis. There is no exactly-once guarantee.

## Testing

`pnpm test` runs Memory, real Worker entry and lifecycle tests, public message/handler behavior and generic implementation registration/failure tests. `tests/contract/queue-contract.ts` accepts a `register` hook for backend suites. Redis integration tests belong to the commercial package; source-contract reuse is separate from packed-install acceptance.

In an application's tests, point `persistence.path` at a temporary directory, or select a `memory` key that does, so state files stay out of the working tree.
