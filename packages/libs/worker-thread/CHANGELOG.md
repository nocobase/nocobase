# @nocobase/worker-thread

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.1

### Patch Changes

- c54e4d8: Preserve inferred host method types so callers can verify Worker RPC compatibility at compile time.

## 0.1.0-beta.0

### Minor Changes

- a04e132: Replace the worker runner and entry APIs with runWorker and defineWorker, and expose typed, namespaced host capabilities through createWorkerRpc. Preserve error codes and causes across the thread boundary.
- 8d2184a: Add a library for running one task in a Node.js worker thread with cancellation and request-response messaging.

## 0.0.1

- Initial package.
