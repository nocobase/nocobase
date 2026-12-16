---
'@nocobase/jobs': minor
'@nocobase/app-skills': patch
---

Add `createWorker` to the jobs service to run CPU-heavy jobs in Node.js worker threads. Declare an ordinary job as a `WorkerJob` subclass or a schedule job as a `WorkerScheduleJob` object from `@nocobase/jobs/worker`; `await jobs.createWorker<typeof Declaration>(moduleUrl, { rpc })` returns a job class or schedule job for the existing executors, and each execution runs in a new worker thread that can call main-thread methods supplied with `createWorkerRpc`. `mode: 'native'` adapts any `new Worker` entry built with `defineWorker` from `@nocobase/worker-thread`.
