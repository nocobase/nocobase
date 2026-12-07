---
'@nocobase/jobs': minor
'@nocobase/app-skills': patch
---

Add `createWorker(entry, options)` to the jobs service. It returns a job class or a schedule job whose every execution runs in a new Node.js worker thread through `@nocobase/worker-thread`, so CPU-heavy work no longer blocks the main thread; `@nocobase/jobs/worker` provides the worker-side `runJobWorker` helper.
