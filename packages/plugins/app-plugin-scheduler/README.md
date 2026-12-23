# @nocobase/app-plugin-scheduler

The administration side of the application's recurring jobs. Jobs are written with the jobs service from `@nocobase/app-server/jobs` (`getScheduleExecutor(scope).addJob(...)`); this plugin records every job registered with `meta.visibility` `system` or `business`, shows them on a read-only page, keeps an overlap-free job to one run across instances, records each run and prunes the history. Without the plugin the same jobs run unchanged and nothing is recorded. The guide for writing a job is the `nocobase-app-plugin-scheduler` Skill in `skills/`.

## What the plugin does

- **Records definitions automatically.** When a job is added, its scope, name, rule, title, description and policy (`overlap`, `pausable`, `manualTrigger`) are written to `schedule_definitions`. A job its code no longer registers is archived and its rule removed when its scope sets up, and, with `scheduler.autoPrune` on, once the application has started, for scopes no loaded plugin opens, on the backend the rule was written to. A job still registered without `meta.visibility` is only hidden from the page: its rule keeps firing. Nothing needs synchronizing by hand.
- **Removes obsolete Scheduler 1.x rules before processing jobs.** To keep these rules during a rolling upgrade, set `scheduler.autoPrune` to `false`. Once all instances run 3.x, set it back to `true` and restart. If cleanup fails, startup continues with a warning and the next startup retries cleanup.
- **Refuses what it cannot check.** While the Scheduler's tables cannot be read, a visible job is neither written to the backend nor run, so a paused job is never switched back on by a database blip; the scope's setup fails and the next setup tries again. A `limit` counts scheduled firings only: running a job by hand does not use it up.
- **Runs an overlap-free job once across instances.** A firing of a job with `overlap: 'skip'` takes a lease on its definition row with one conditional update and renews it every 20 seconds. Another instance's firing is recorded `skipped`. A lease not renewed for 60 seconds may be taken over by the next firing, which marks the lost run `interrupted`; when the lost instance finishes later, its result is discarded, so it never overwrites the newer run. A firing's start is written in one transaction with a conditional renewal of its lease, so a start delivered late writes nothing either. Each `overlap: 'allow'` run holds its own lease. A retry the backend makes under the same job id reopens the run by the attempt number it records, on whichever instance it runs; an earlier attempt that comes back late changes nothing. A paused job whose rule is still in the backend does not fire on schedule.
- **Counts each run once.** A run is counted on its definition while that row is locked by the transaction that records the start, so firings starting together on several instances are all counted.
- **Records each run** with its trigger (`scheduled` or `manual`, and who ran it), duration, a one-line failure reason and the job's returned summary, with values under keys such as `password`, `token`, `secret` or `key` redacted and at most 16 KB kept; history written before redaction existed is redacted as it is read. A run whose start could not be recorded, for example during a database blip, is still recorded when it ends.
- **Prunes history daily** with the system job `prune-occurrences`: runs planned more than `retentionDays` ago are deleted, then each job keeps its newest `maxOccurrencesPerSchedule` runs, failed and interrupted runs within the retention window kept beyond the limit. It also closes runs left `running` by a stopped instance and manual runs nobody picked up within a day.

**Make runs idempotent.** A process frozen for longer than the lease can resume after another instance took the job over: its result is discarded, but whatever it already did outside the database happened twice. A job with external side effects must be safe to repeat, for example keyed by the run's `jobId`.

## Page and permissions

The Client plugin registers **Settings → Automation → Schedules** (`/settings/automation/schedules`). The Tasks tab lists jobs by type (business or system) with their state, rule, next and last run; the Runs tab shows the history of every job, filtered by job, result, trigger and time; the Configuration tab shows the jobs backend, its queues and the history settings with where each value comes from. Everything is read-only unless the job's code allows a change and the user may manage schedules: then the page shows a switch for `pausable` jobs, **Run now** for `manualTrigger` jobs and **Retry** for their failed or interrupted runs. Replace the page with a component for the route id `@nocobase/app-plugin-scheduler:schedules` in `routeComponentOverrides`.

`page:settings.schedules/access` opens the page. `scheduler.schedules/read` reads jobs and runs; `scheduler.schedules/manage` pauses, resumes, runs and retries them and changes the history settings. Neither implies the other, and every route checks its action before looking anything up.

| Operation                     | Route                                                  | Action   |
| ----------------------------- | ------------------------------------------------------ | -------- |
| `schedulerListSchedules`      | `GET /api/scheduler/schedules`                         | `read`   |
| `schedulerGetSchedule`        | `GET /api/scheduler/schedules/:scheduleId`             | `read`   |
| `schedulerListOccurrences`    | `GET /api/scheduler/schedules/:scheduleId/occurrences` | `read`   |
| `schedulerListAllOccurrences` | `GET /api/scheduler/occurrences`                       | `read`   |
| `schedulerEnableSchedule`     | `POST /api/scheduler/schedules/:scheduleId/enable`     | `manage` |
| `schedulerDisableSchedule`    | `POST /api/scheduler/schedules/:scheduleId/disable`    | `manage` |
| `schedulerRunSchedule`        | `POST /api/scheduler/schedules/:scheduleId/run`        | `manage` |
| `schedulerRetryOccurrence`    | `POST /api/scheduler/occurrences/:occurrenceId/retry`  | `manage` |
| `schedulerUpdateConfig`       | `PATCH /api/scheduler/config`                          | `manage` |

Every answer is sent with `Cache-Control: private, no-store`, every write is audited, and run history pages by a `(scheduledAt, id)` cursor. A switch or run the job's code does not allow answers 403 `SCHEDULE_OPERATION_DISABLED`; running an overlap-free job that is running answers 409 `SCHEDULE_ALREADY_RUNNING`, and retrying a run that is still alive or succeeded answers 409 `OCCURRENCE_NOT_RETRYABLE`. When the jobs backend refuses a switch or a run, the answer is 503 `SCHEDULER_UNAVAILABLE`, the switch stays on only when it was on before and the backend still holds the job's rule, otherwise the job is paused and its scheduled firings are refused, so a failure never switches a paused job on, and the backend's message goes to the server log only; a rule the backend took stays switched on even when its next firing could not be noted. The Configuration tab says whether the backend the plugin's jobs run on answered: reachable when the plugin's own executor read its rules (or, without one, a job queue on the same configuration read its counts) within three seconds, not reachable when that failed, and not verified when this instance had nothing on it to ask. It does not check that every instance uses the same configuration. A cluster check reads the same answer from `schedulerReadinessToken` (`@nocobase/app-plugin-scheduler/server`) with `probe()`; the plugin registers no check itself. The routes are documented under the `Scheduler` tag at `/api/swagger/docs`.

## Configuration

An application declares the `scheduler` section with `defineSchedulerConfig()` from `@nocobase/app-plugin-scheduler/server`:

| Key                                   | Environment                              | Default            | Changed on the page |
| ------------------------------------- | ---------------------------------------- | ------------------ | ------------------- |
| `scheduler.jobs`                      | `SCHEDULER_JOBS`                         | `jobs.default`     | No, restart         |
| `scheduler.retentionDays`             | `SCHEDULER_RETENTION_DAYS`               | `90` (1–3650)      | Yes, next cleanup   |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (100–50000) | Yes, next cleanup   |
| `scheduler.autoPrune`                 | `SCHEDULER_AUTO_PRUNE`                   | `true`             | No, restart         |

`scheduler.jobs` names the `jobs` configuration the plugin's own jobs and the deprecated `defineSchedule()` schedules run on. A section declared without the history settings reads their defaults and shows them read-only. An application whose `server/config/scheduler.ts` declares only `jobs`, as the default template's does, saves nothing on the page until it uses `defineSchedulerConfig()`.

## Deprecated compatibility

`schedulerServiceToken` from `@nocobase/app-plugin-scheduler/server/tokens` still resolves: `defineSchedule()` adds a `business`, pausable job under the plugin's scope whose run calls the target given to `registerTarget()`, and `drain()` shuts that executor down. The job's name is the key with `%` and `:` percent-encoded (`api-keys:cleanup` runs as `api-keys%3Acleanup`), so distinct keys keep distinct jobs; the key itself is kept. A target answering `skipped` records a skipped run; one answering `accepted` leaves the run `waiting` until `reportCompletion()` reports its result for the reference it answered with. A report for another reference, such as one from a target started before another instance took the run over, is ignored; one made before the run is recorded `waiting` is kept on the run, redacted and within 16 KB like any summary (over that, the kept reports give up their summaries before any reference or result is dropped), applied then and cleared once the run ends. The target starts only once the run's start is recorded. Existing definitions keep their rows and history. `pnpm nocobase scheduler sync` only prints that schedules synchronize automatically. Each logs a deprecation warning once; move to `getScheduleExecutor(scope).addJob()` and remove the plugin's entry from `cli/plugins.ts`.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-scheduler check
```

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject scheduler --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject scheduler schedules schedulerListAllOccurrences`. The application loads its copy in place of the original.

Pages: `schedules`.
