# Worker thread

`@nocobase/worker-thread` runs one task in a new Node.js worker thread. `runWorker` returns `{ status: 'done', value }`, `{ status: 'failed', error }`, or `{ status: 'interrupted' }` after the thread exits and the library releases its listeners, timers, and RPC connection. The caller controls concurrency.

## Run a task

In this checkout, run the standalone and RPC examples with Node.js 24 or later.

```sh
node packages/libs/worker-thread/examples/standalone.mjs
node packages/libs/worker-thread/examples/with-rpc.ts
```

```js
// main.mjs
import { runWorker } from '@nocobase/worker-thread';

const outcome = await runWorker({
  entry: new URL('./sum-worker.mjs', import.meta.url),
  task: [1, 2, 3],
  taskTimeout: 10_000,
});
```

```js
// sum-worker.mjs
import { defineWorker } from '@nocobase/worker-thread/worker';

defineWorker((numbers, { signal }) => {
  signal.throwIfAborted();
  return numbers.reduce((sum, value) => sum + value, 0);
});
```

Call `defineWorker` once at the top level of a Worker entry. The handler can return a value or a promise. `entry` accepts the same forms as Node's `new Worker`, including absolute paths, paths relative to the working directory, `file:` and `data:` URL objects, and a code string with `workerOptions: { eval: true }`. Use a file entry or an absolute module URL to import the library from a data URL. `workerOptions` accepts a native options object or a function of the task. Supply `workerData` and `transferList` from the function when transferring resources so every run gets fresh objects. The library keeps user-supplied `workerData` intact.

## Expose host methods

Build a plain object of callbacks and nested namespaces in the consuming application and pass it to `createWorkerRpc`. Bind services in those callbacks and validate their inputs and permissions there. The configuration can be shared across concurrent executions. Each execution creates its own birpc connection and request state. Only the configuration's own enumerable function properties are callable, and the namespace key `then` is reserved.

`createWorkerRpc` infers the provided host methods and preserves their types in `WorkerRpc<THost>`. Use `satisfies WorkerRpc<RequiredHost>` to check a composed configuration against a Worker's host contract while keeping the full inferred type. The configuration may provide extra capabilities. Synchronous and asynchronous methods are compatible when their parameters and awaited results satisfy the contract. TypeScript rejects missing methods and incompatible signatures.

The [RPC example](./examples/with-rpc.ts) composes two application services and uses `ReturnType<typeof createReportHost>` for the host contract. The [Worker entry](./examples/report-worker.ts) imports that contract with `import type`, so the host-side service code stays on the main thread. `WorkerContext<THost>` exposes `host` as `RemoteApi<THost>`. Each remote method accepts the original parameters and returns a promise of the awaited result. Use `reportProgress(payload)` for progress with the main thread's optional `onProgress` callback. Await it when the callback must finish before the task returns. Without a callback, progress is acknowledged and discarded.

Tasks, results, and RPC arguments and replies use structured clone. Send data such as IDs and records. Keep service objects, functions, database connections, and raw HTTP requests on the host. Remote errors carry their name, message, stack, and any structured-cloneable code and cause. Error causes preserve their own error details recursively. Await calls whose effects or errors the task needs to observe. Discarded RPC promises are handled by the library, and outstanding calls are rejected when a task ends or its connection closes.

## Cancellation and deadlines

An already-aborted `signal` skips Worker creation. Aborting a running task signals the handler and rejects its pending host and progress calls. Use the Worker signal with cancellable APIs or check it with `signal.throwIfAborted()`. Throwing the signal's reason, or a Node.js `AbortError` caused by it, yields `interrupted`. A valid result or an unrelated business error during the grace period still yields `done` or `failed`, respectively.

A synchronous CPU loop cannot process cancellation messages. The host terminates the thread when the `abortTimeout` grace period expires. It defaults to 5 seconds, with zero terminating immediately. The host also terminates the Worker after receiving its result to release handles that the entry left open.

`startupTimeout` defaults to 30 seconds for the entry to finish its handshake. Optional `taskTimeout` starts after the handshake and stops the thread on expiry. `defineWorker(handler, { rpcTimeout })` sets the per-call host and progress deadline, which defaults to 30 seconds. Startup, task, and uncaught RPC timeouts yield `failed`.

An RPC timeout, abort, or closed connection only ends the remote wait. An already-started host operation can finish and commit. Bind the caller's `AbortSignal` to host operations that support cancellation, and make retried writes idempotent using a stable operation key or application transaction rules. For example, construct a per-execution RPC configuration with `load: (id) => service.load(id, { signal: controller.signal })` and pass that same controller's signal to `runWorker`. Keep the host-side deadline explicit when an operation must end independently of the Worker.

## Adapt a module export

Use a dedicated Worker entry that calls `defineModuleWorker(adapter)` when a consumer needs to load a task module. Pass `{ module: absoluteFileUrl.href, exportName: 'name', input }` as the task. Use a trusted module specifier. The export name defaults to `default`. The adapter receives `(exported, input, context)` inside the Worker and can invoke a function, instantiate a class, or call a method on an exported object. The adapter owns the input mapping, instance lifecycle, and application-specific validation. It receives the same signal, host proxy, and progress function as a native entry.

The library uses a private, versioned birpc transport for task execution, cancellation, progress, and host capabilities. Both ends should use the same library version. Custom Worker messages are ignored. Call `defineWorker` or `defineModuleWorker` to participate in the task protocol.
