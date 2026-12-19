---
'@nocobase/queue': minor
---

Add `queue.createWorker()` for default-exported queue consumers and native Worker entries. Shared Worker RPC checks the host methods required by a default-exported consumer at compile time, and the queue manages retries, cancellation, and shutdown.
