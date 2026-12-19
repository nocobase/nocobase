---
'@nocobase/app-plugin-scheduler': minor
---

Rebuild the Scheduler as the control plane of `@nocobase/jobs`: it records every job registered with `meta.visibility`, keeps an overlap-free job to one run across instances with a renewable lease, records each run with its trigger, duration and redacted summary, prunes history by age and per-job count, and adds routes to run a job now, retry a failed run and change the history settings. The Schedules page is read-only unless a job's code allows pausing or manual runs. `schedulerServiceToken.defineSchedule()`, `registerTarget()` and the `scheduler sync` command are deprecated and kept as compatibility shims: a former key keeps its definition and history under a job name with `%` and `:` percent-encoded, and an `accepted` target answer leaves its run waiting until `reportCompletion()` reports the result.
