---
'@nocobase/queue': minor
---

Add `queue.createWorker()` for default-exported queue consumers and native Worker entries. Consumers can call host methods through shared Worker RPC while the queue manages retries, cancellation, and shutdown.
