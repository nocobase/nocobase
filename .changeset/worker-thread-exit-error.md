---
'@nocobase/worker-thread': minor
---

Fail a worker that exits without a result with an exported `WorkerExitError` carrying its `exitCode`, so callers can tell such an exit apart from a reported failure.
