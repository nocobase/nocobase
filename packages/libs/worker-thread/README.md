# Worker thread

Use `@nocobase/worker-thread` to run one task per Node.js worker thread. Each call to `runWorkerTask` starts its own thread and returns an outcome after the thread exits. The caller controls concurrency.

## Run a task

```js
// host.mjs
import { runWorkerTask } from '@nocobase/worker-thread';

const controller = new AbortController();
const outcome = await runWorkerTask({
  entry: new URL('./worker.mjs', import.meta.url),
  task: { numbers: [1, 2, 3] },
  signal: controller.signal,
  onRequest: (progress) => console.log(progress),
});
```

```js
// worker.mjs
import { serveWorkerTask } from '@nocobase/worker-thread/worker';

serveWorkerTask(async ({ numbers }, { signal, request }) => {
  signal.throwIfAborted();
  const sum = numbers.reduce((total, number) => total + number, 0);
  await request({ percent: 100 });
  return sum;
});
```

Use the same entries as Node's `new Worker`, including paths relative to the working directory, absolute paths, `file:` and `data:` URL objects, and code strings with `workerOptions: { eval: true }`. Native options can be supplied as an object or a function of the task. Supply `workerData` and `transferList` together from a function when transferring resources so each execution gets fresh objects. Task inputs, results, requests and replies use structured clone.

The outcome is `{ status: 'done', value }`, `{ status: 'failed', error }`, or `{ status: 'interrupted' }`. A worker startup error, clone failure, crash or exit without a result produces a failure; an exit without a result fails with a `WorkerExitError` carrying its `exitCode`, so callers can tell it apart, for example when the worker exits in response to cancellation. Handler errors preserve their name, message and stack across the thread boundary.

## Cancellation

An already-aborted signal skips thread creation. Aborting an active task sends an abort message to the worker, which aborts the handler's signal and rejects any pending worker-side requests. Give that signal to cancellable APIs or call `signal.throwIfAborted()` when the handler can stop. Throwing the worker signal's reason or a Node `AbortError` caused by it produces `interrupted`. A business failure, including an unrelated abort or timeout, still produces `failed`. A valid result sent during the grace period can still complete the task.

The host terminates a worker that provides no result before `abortTimeout` elapses after cancellation. The default is 5000 ms, and zero terminates immediately. CPU-bound handlers need to yield to the worker's event loop to receive the abort message. The host also terminates the worker after any accepted result to release handles the handler left open.

## Protocol

The `/worker` subpath depends only on Node built-ins. It exports `serveWorkerTask`, the protocol tag `WORKER_TASK_PROTOCOL` (`nocobase.worker-task/1`), and message types for custom entries.

| Direction     | Type       | Fields                             |
| ------------- | ---------- | ---------------------------------- |
| Host → worker | `run`      | `task`                             |
| Host → worker | `abort`    |                                    |
| Host → worker | `response` | `id` and either `value` or `error` |
| Worker → host | `request`  | `id` and `request`                 |
| Worker → host | `done`     | `value` (may be `undefined`)       |
| Worker → host | `fail`     | `error` and optional `interrupted` |

Every protocol message has a `protocol` field with the versioned tag. Messages without the matching tag are ignored. A malformed message with the matching tag from the worker fails the execution. Request IDs are positive safe integers scoped to one execution. Error records carry `name`, `message` and optional `stack`.

Host callbacks can run concurrently and reply in any order. Await `request()` in the worker when a host operation must finish before the task reports its result or when the handler needs to observe request errors. Cancellation or thread exit can settle the task independently of outstanding host callbacks. A callback that has already started keeps its own lifecycle, so callers should manage cancellation of any host-side work they start.
