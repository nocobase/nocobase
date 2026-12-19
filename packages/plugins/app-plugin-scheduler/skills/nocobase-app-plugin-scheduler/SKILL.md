---
name: nocobase-app-plugin-scheduler
description: Write recurring jobs in NocoBase 3 with the application's jobs service (`@nocobase/jobs`), and decide whether administrators see them on the Schedules page. Use when adding, changing, testing or reviewing a scheduled job, or migrating one off the deprecated `schedulerServiceToken.defineSchedule()`.
metadata:
  short-description: Recurring jobs on @nocobase/jobs, shown on the Schedules page when they matter to administrators
---

# Recurring Jobs

A recurring job is a `ScheduleExecutor` rule from the application's jobs service (`jobExecutorServiceToken` in `@nocobase/app-server/jobs`). The Scheduler plugin adds nothing to write: it records every job registered with `meta.visibility` `system` or `business`, shows it read-only on **Settings → Automation → Schedules**, keeps an overlap-free job to one run across instances, and records each run. Without the plugin the same code runs unchanged; nothing is recorded.

## Choose in Three Steps

| Step                   | Question                                                  | Answer                                                                                                                                               |
| ---------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Shape of the work   | Once, now or after a delay, or again and again on a rule? | Once: a `JobExecutor` job (queue `delay` for later). On a rule: a `ScheduleExecutor` job, below.                                                     |
| 2. Who needs to see it | Should an administrator see the job and its runs?         | No, or it fires every few seconds: leave `meta` out (`internal`). Maintenance: `visibility: 'system'`. A business process: `visibility: 'business'`. |
| 3. What they may do    | May an administrator pause it or run it by hand?          | Read-only by default. Set `pausable: true` and `manualTrigger: true` only when pausing loses nothing and an extra run is harmless.                   |

`overlap` defaults to `'skip'`: a firing that meets a running one of the same job, on any instance, is recorded `skipped`. Use `'allow'` only for work whose runs are independent.

## Template 1 — A Visible Job

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class ReconcileProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = '@acme/orders/reconcile';
  private executor?: ScheduleExecutor;

  public override async start(): Promise<void> {
    const orders = this.app.container.resolve(orderServiceToken);
    const executor = this.app.container
      .resolve(jobExecutorServiceToken)
      .getScheduleExecutor('@acme/orders');
    await executor.addJob({
      name: 'daily-reconcile',
      options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
      meta: {
        title: { key: 'jobs.dailyReconcile.title', ns: '@acme/orders' },
        description: {
          key: 'jobs.dailyReconcile.description',
          ns: '@acme/orders',
        },
        visibility: 'business',
        pausable: true,
        manualTrigger: true,
      },
      execute: async ({ jobId, scheduledAt, signal }) => {
        const result = await orders.reconcile({
          before: scheduledAt,
          idempotencyKey: jobId,
          signal,
        });
        // Shown in the run's details; values under keys such as password, token or secret are redacted.
        return { reconciled: result.count };
      },
    });
    await executor.setup();
    this.executor = executor;
  }

  public override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

Put the title and description in the plugin's server locales so the page shows them in every language. A job its code stops registering is archived on the next start and its rule removed; its history stays. Dropping `meta.visibility` only hides a job from the page: it keeps running. A `limit` counts scheduled firings, not runs started by hand.

## Template 2 — A Job That Hands Long Work to a Queue

```ts
execute: async ({ jobId }) => {
  const receipt = await jobs.getJobExecutor('@acme/orders').addJob(new ExportOrdersJob({ firingId: jobId }));
  return { enqueuedJobId: receipt.jobId };
},
```

The run records the hand-off; the queued job reports its own outcome. Pass `jobId` on so logs and the export can be traced back to the run.

## Template 3 — A Test Without Waiting for the Clock

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';

const { service, cleanup } = createTestJobExecutorService();
try {
  const executor = service.getScheduleExecutor('@acme/orders');
  await executor.addJob(reconcileJob);
  await executor.setup();
  const ended = new Promise((resolve) => {
    const stop = executor.subscribe((event) => {
      if (event.name === 'ScheduleEnd' || event.name === 'ScheduleError') {
        stop();
        resolve(event);
      }
    });
  });
  await executor.triggerNow('daily-reconcile');
  expect(await ended).toMatchObject({
    name: 'ScheduleEnd',
    result: { reconciled: 3 },
  });
} finally {
  await cleanup();
}
```

## Make Runs Idempotent

Every run must be safe to repeat. The Scheduler keeps an overlap-free job to one running firing with a lease that a running instance renews every 20 seconds; when an instance stops renewing for 60 seconds, for example a process frozen by a long pause, another instance may start the job again. The late instance's result is then discarded and its run shows `interrupted`, but its side effects already happened. A job that writes to another system, sends messages or charges money must therefore be idempotent, for example keyed by the run's `jobId` or by the period it covers.

## Do Not

- Call the deprecated `schedulerServiceToken.defineSchedule()` or `registerTarget()`, or import `@nocobase/app-plugin-scheduler/server/tokens`; they only bridge older code onto the template above.
- Call `executor.setup()` in `register()` or `boot()`: add jobs and set up in `start()`, once every service the job uses is ready.
- Call `removeJob()` in `shutdown()`: it deletes the rule for every instance. Call `executor.shutdown()`.
- Wait for a cron or `sleep` in a test: trigger with `triggerNow()` and wait for the event.
- Write to `schedule_definitions`, `schedule_occurrences` or the backend's rules directly, or add jobs under the `@nocobase/app-plugin-scheduler` scope.
- Mark a job that fires more often than once a minute as `system` or `business`; leave its `meta` out.

## Administration and Configuration

`scheduler.schedules/read` shows the page and its API; `scheduler.schedules/manage` allows pausing, running and retrying the jobs whose code allows it, and changing the history settings. The routes live under `/api/scheduler` and are documented under the `Scheduler` tag at `/api/swagger/docs`. History is pruned daily: runs older than `scheduler.retentionDays` (default 90) go, and each job keeps at most `scheduler.maxOccurrencesPerSchedule` runs (default 1000), failed runs inside the retention window kept beyond it. To replace the page, pass a component for the route id `@nocobase/app-plugin-scheduler:schedules` in `routeComponentOverrides`; to copy a page or route into the application, run `pnpm nocobase plugin eject scheduler --list`.
