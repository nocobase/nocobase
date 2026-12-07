---
'@nocobase/worker-thread': minor
---

Replace the worker runner and entry APIs with runWorker and defineWorker, and expose typed, namespaced host capabilities through createWorkerRpc. Preserve error codes and causes across the thread boundary.
