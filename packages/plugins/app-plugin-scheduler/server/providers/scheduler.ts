import { type AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  jobExecutorServiceToken,
  managedJobExecutorServiceToken,
  type AppJobsConfig,
} from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';
import type {
  JobsLogger,
  ManagedJobExecutorService,
  ScheduleExecutor,
} from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

import { readSchedulerSettings, type SchedulerConfig } from '../config.js';
import { SchedulerGovernor, type OrphanSchedule } from '../governor.js';
import { describeSchedulerJobs } from '../jobs-info.js';
import {
  LegacySchedulerService,
  schedulerServiceToken,
} from '../legacy-compat.js';
import { createPruneJob } from '../prune.js';
import { schedulerReadinessToken } from '../readiness.js';
import {
  SchedulerAdministration,
  schedulerAdministrationToken,
} from '../service.js';
import { ScheduleStore } from '../store.js';

/** This plugin's scope on the application's jobs service. */
export const SCHEDULER_SCOPE: string = '@nocobase/app-plugin-scheduler';

/**
 * Attaches the Scheduler's control plane to the application's jobs service while providers register, so it sees every
 * schedule whichever order providers start in; runs the Scheduler's own maintenance job; archives, once the whole
 * application has started, the schedules no loaded plugin registers any more.
 */
export class SchedulerProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-scheduler';
  private governor: SchedulerGovernor | undefined;
  private executor: ScheduleExecutor | undefined;
  private legacy: LegacySchedulerService | undefined;
  private started = false;
  private loggerInstance: JobsLogger | undefined;

  private logger(): JobsLogger | undefined {
    const { container } = this.app;
    this.loggerInstance ??= container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('scheduler')
      : undefined;
    return this.loggerInstance;
  }

  private jobs(): ManagedJobExecutorService | undefined {
    const { container } = this.app;
    return container.has(managedJobExecutorServiceToken)
      ? container.resolve(managedJobExecutorServiceToken)
      : undefined;
  }

  public override register(): void {
    const { container } = this.app;
    const logger: JobsLogger = {
      debug: (bindings, message) => this.logger()?.debug(bindings, message),
      info: (bindings, message) => this.logger()?.info(bindings, message),
      warn: (bindings, message) => this.logger()?.warn(bindings, message),
      error: (bindings, message) => this.logger()?.error(bindings, message),
    };
    const database = () => container.resolve(databaseManagerToken);
    const governor = new SchedulerGovernor({
      database,
      appName: this.app.appName,
      logger,
      findExecutor: (scope) => this.jobs()?.findScheduleExecutor(scope),
      registeredNames: (scope) =>
        (this.jobs()?.listRegisteredSchedules() ?? [])
          .filter((descriptor) => descriptor.scope === scope)
          .map((descriptor) => descriptor.job.name),
    });
    this.governor = governor;
    // Synchronous and without IO: the governor reaches the database only once a schedule is written or fires.
    this.jobs()?.attachScheduleGovernor(governor);
    container.singleton(
      schedulerAdministrationToken,
      () =>
        new SchedulerAdministration({
          store: new ScheduleStore(database, this.app.appName),
          governor,
          jobs: () => this.jobs(),
          logger,
          scope: SCHEDULER_SCOPE,
          config: this.app.config,
          describeJobs: () =>
            describeSchedulerJobs({
              config: this.app.config,
              appName: this.app.appName,
              rootDir: this.app.paths.rootDir,
              storagePath: this.app.paths.storage('jobs'),
            }),
        }),
    );
    container.singleton(schedulerReadinessToken, () => ({
      probe: () =>
        container.resolve(schedulerAdministrationToken).probeBackend(),
    }));
    // Created only when something resolves it: an application that never calls the former service pays nothing.
    container.singleton(schedulerServiceToken, () => {
      this.legacy ??= new LegacySchedulerService({
        logger,
        addJob: (job) =>
          this.started ? this.executor?.addJob(job) : undefined,
        drain: () => this.executor?.shutdown() ?? Promise.resolve(),
        complete: (jobNames, jobId, reference, completion) =>
          governor.completeWaiting(
            SCHEDULER_SCOPE,
            jobNames,
            jobId,
            reference,
            completion,
          ),
        started: (jobName, jobId) =>
          governor.whenStarted(SCHEDULER_SCOPE, jobName, jobId),
      });
      return this.legacy;
    });
  }

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const executor = jobs.getScheduleExecutor(
      SCHEDULER_SCOPE,
      this.jobsConfiguration(),
    );
    this.executor = executor;
    const { container, config, appName } = this.app;
    await executor.addJob(
      createPruneJob({
        database: () => container.resolve(databaseManagerToken),
        appName,
        settings: () => readSchedulerSettings(config),
        governor: this.governor!,
      }),
    );
    // Schedules defined through the deprecated service before this start; later ones are added as they come.
    for (const job of this.legacy?.jobs() ?? []) await executor.addJob(job);
    this.started = true;
    await executor.setup();
  }

  /**
   * Once every provider has started, archives the schedules no loaded plugin registers and removes their rules. An
   * application whose instances run different plugin sets turns this off with `scheduler.autoPrune: false`.
   */
  public override async ready(): Promise<void> {
    const jobs = this.jobs();
    if (!jobs || !this.governor) return;
    if (!readSchedulerSettings(this.app.config).autoPrune) return;
    let orphans: OrphanSchedule[];
    try {
      orphans = await this.governor.archiveUnregistered(
        jobs.listRegisteredSchedules(),
      );
    } catch (error) {
      this.logger()?.warn(
        { error },
        'Could not archive the schedules no plugin registers',
      );
      return;
    }
    if (!orphans.length) return;
    this.logger()?.info(
      { schedules: orphans },
      'Archived the schedules no loaded plugin registers',
    );
    for (const { scope, jobName, backendName } of orphans) {
      try {
        // A scope no loaded plugin uses has no executor yet: open one on the backend the rule was written to, without
        // consuming, to remove its rule.
        let executor = jobs.findScheduleExecutor(scope);
        if (!executor) {
          executor = jobs.getScheduleExecutor(
            scope,
            backendName === 'memory' ? undefined : backendName,
          );
          await executor.setup({ consume: false });
        }
        await executor.removeJob(jobName);
      } catch (error) {
        this.logger()?.warn(
          { error, scope, jobName },
          'Could not remove the rule of an archived schedule',
        );
      }
    }
  }

  public override async shutdown(): Promise<void> {
    this.started = false;
    // Other plugins' firings keep reporting to the governor until the jobs service shuts their executors down.
    await this.executor?.shutdown();
  }

  /**
   * The `jobs` configuration `scheduler.jobs` names. The jobs service would fall back to `jobs.default` for a name it
   * does not know, which would put the schedules on another backend without a word, so an unknown name refuses to
   * start instead.
   */
  private jobsConfiguration(): string | undefined {
    const name = this.app.config.get<SchedulerConfig>('scheduler')?.jobs;
    if (name === undefined) return undefined;
    const jobs = this.app.config.get<AppJobsConfig>('jobs');
    const selected =
      name !== 'default' && jobs?.backends && Object.hasOwn(jobs.backends, name)
        ? jobs.backends[name]
        : undefined;
    if (!selected || typeof selected !== 'object') {
      throw new Error(
        `scheduler.jobs names "${name}", which is not a jobs configuration.`,
      );
    }
    return name;
  }
}
