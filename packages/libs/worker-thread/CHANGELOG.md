# @nocobase/worker-thread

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
