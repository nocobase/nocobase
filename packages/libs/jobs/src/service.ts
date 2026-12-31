import {
  selectJobsConfig,
  type ResolvedJobsConfig,
  type JobsConfig,
} from './config.js';
import { JobsBackendRegistry, type JobsImplementation } from './adapters.js';
import type { ScheduleExecutor } from './schedule/types.js';
import type {
  JobExecutorService,
  JobsDescription,
  JobsLogger,
} from './types.js';
import { assertValidScope } from './validation.js';
import { createWorker } from './create-worker.js';
import type { JobExecutor } from './job/types.js';
import { BackendScheduleExecutor } from './schedule/executor.js';
import { BackendJobExecutor } from './job/executor.js';
import type { JobQueueCounts } from './job/backend.js';
import type {
  ScheduleGovernor,
  RegisteredScheduleDescriptor,
} from './types.js';
import { jobStateFilePath } from './job/memory/state-file.js';
/** Reports that an executor runs on the built-in memory configuration. */
export interface JobsFallbackEvent {
  readonly scope: string;
  /** The configuration key the consumer asked for, when it named one. */
  readonly name?: string;
}

/**
 * What the application supplies. The package reads neither application
 * settings nor the process environment itself.
 */
export interface JobExecutorServiceDependencies {
  /** The namespace of every configuration that sets none. */
  readonly appName: string;
  /** Where memory configurations without `persistence.path` keep their state. */
  readonly storagePath: string;
  readonly logger?: JobsLogger;
  /**
   * Called once for each executor created on the built-in memory
   * configuration, which runs on one host only.
   */
  readonly onFallback?: (event: JobsFallbackEvent) => void;
}

/** The service as its owner holds it: consumers see `JobExecutorService`. */
export interface ManagedJobExecutorService extends JobExecutorService {
  attachScheduleGovernor(governor: ScheduleGovernor): void;
  listRegisteredSchedules(): readonly RegisteredScheduleDescriptor[];
  findScheduleExecutor(scope: string): ScheduleExecutor | undefined;
  describeQueues(): Promise<
    readonly {
      readonly scope: string;
      readonly backend: string;
      readonly counts?: JobQueueCounts;
    }[]
  >;
  describe(): JobsDescription;
  /** Shuts every executor down. Safe to call more than once. */
  shutdown(): Promise<void>;
}

export function createJobExecutorServiceWith(
  config: JobsConfig | undefined,
  dependencies: JobExecutorServiceDependencies,
  registry: JobsBackendRegistry,
): ManagedJobExecutorService {
  const executors = new Map<string, ScheduleExecutor>();
  const jobs = new Map<string, JobExecutor>();
  const memoryJobs = new Map<
    string,
    { config: ResolvedJobsConfig; executor: JobExecutor }
  >();
  let governor: ScheduleGovernor | undefined;
  const schedules = new Map<
    ScheduleExecutor,
    { scope: string; backend: string }
  >();
  const queues = new Map<JobExecutor, { scope: string; backend: string }>();
  let shutdownPromise: Promise<void> | undefined;

  return {
    createWorker,
    attachScheduleGovernor(value) {
      if (shutdownPromise)
        throw new Error('The jobs service has been shut down.');
      governor = value;
      for (const [executor, { scope, backend }] of schedules)
        if (executor instanceof BackendScheduleExecutor)
          executor.configure(scope, backend, value);
    },
    listRegisteredSchedules() {
      return [...schedules.keys()].flatMap((executor) =>
        executor instanceof BackendScheduleExecutor
          ? executor.descriptors()
          : [],
      );
    },
    findScheduleExecutor(scope) {
      for (const [executor, info] of schedules)
        if (info.scope === scope) return executor;
      return undefined;
    },
    async describeQueues() {
      if (shutdownPromise) return [];
      return Promise.all(
        [...queues]
          .filter(
            ([executor]) =>
              !(executor instanceof BackendJobExecutor) || executor.active,
          )
          .map(async ([executor, info]) => {
            const counts =
              executor instanceof BackendJobExecutor
                ? await executor.counts()
                : undefined;
            return { ...info, ...(counts ? { counts } : {}) };
          }),
      );
    },

    registerImplementation<TConfig extends ResolvedJobsConfig>(
      name: string,
      implementation: JobsImplementation<TConfig>,
    ): void {
      if (shutdownPromise)
        throw new Error('Jobs backend registration is closed.');
      registry.register(name, implementation);
    },

    getScheduleExecutor(scope: string, name?: string): ScheduleExecutor {
      if (shutdownPromise) {
        throw new Error('The jobs service has been shut down.');
      }
      assertValidScope(scope);
      const selection = selectJobsConfig(config, name);
      // Cache identity includes the selected key. Existing Schedule queues do
      // not: equal connections, namespaces and scopes share physical firings.
      const identity = JSON.stringify([selection.key, scope]);
      const existing = executors.get(identity);
      if (existing) return existing;
      const selected = registry.select(config, name, scope, dependencies);
      const resolved = selected.config;
      const executor = selected.createScheduleExecutor();
      const backend = resolved.builtIn ? 'memory' : resolved.key;
      schedules.set(executor, { scope, backend });
      if (executor instanceof BackendScheduleExecutor)
        executor.configure(scope, backend, governor);
      executors.set(identity, executor);
      if (resolved.builtIn) {
        dependencies.onFallback?.({
          scope,
          ...(name !== undefined ? { name } : {}),
        });
      }
      return executor;
    },

    getJobExecutor(scope: string, name?: string): JobExecutor {
      if (shutdownPromise)
        throw new Error('The jobs service has been shut down.');
      assertValidScope(scope);
      const selection = selectJobsConfig(config, name);
      const identity = JSON.stringify([selection.key, scope]);
      const existing = jobs.get(identity);
      if (existing) return existing;
      const selected = registry.select(config, name, scope, dependencies);
      const resolved = selected.config;
      // Memory keys naming the same file share one executor: two in-process
      // writers would overwrite each other's pending snapshot at shutdown.
      const file = selected.memory
        ? jobStateFilePath(selected.memory)
        : undefined;
      const shared = file === undefined ? undefined : memoryJobs.get(file);
      if (shared) {
        if (
          shared.config.concurrency !== resolved.concurrency ||
          shared.config.attempts !== resolved.attempts
        ) {
          throw new Error(
            `Jobs configurations "${shared.config.key}" and "${resolved.key}" share the memory task file ${file} for scope "${scope}" but set different concurrency or attempts.`,
          );
        }
        jobs.set(identity, shared.executor);
        return shared.executor;
      }
      const executor = selected.createJobExecutor();
      queues.set(executor, {
        scope,
        backend: resolved.builtIn ? 'memory' : resolved.key,
      });
      if (executor instanceof BackendJobExecutor) executor.setScope(scope);
      jobs.set(identity, executor);
      if (file !== undefined)
        memoryJobs.set(file, { config: resolved, executor });
      if (resolved.builtIn)
        dependencies.onFallback?.({
          scope,
          ...(name !== undefined ? { name } : {}),
        });
      return executor;
    },

    describe(): JobsDescription {
      const defaultKey = selectJobsConfig(config, undefined).key;
      const backends = Object.entries(config?.backends ?? {}).map(
        ([name, entry]) => {
          const adapter =
            typeof entry?.adapter === 'string' ? entry.adapter : '';
          return { name, adapter, ...registry.describe(adapter) };
        },
      );
      const configured = config?.default;
      const adapter =
        configured === undefined
          ? 'memory'
          : (backends.find(({ name }) => name === configured)?.adapter ?? '');
      const selections = new Map<
        string,
        { consumer: string; backend: string }
      >();
      for (const identity of [...executors.keys(), ...jobs.keys()]) {
        const [key, scope] = JSON.parse(identity) as [string, string];
        if (key !== defaultKey)
          selections.set(identity, { consumer: scope, backend: key });
      }
      return {
        default: configured ?? null,
        adapter,
        ...registry.describe(adapter),
        backends,
        selections: [...selections.values()],
      };
    },

    shutdown(): Promise<void> {
      shutdownPromise ??= Promise.allSettled(
        [...executors.values(), ...new Set(jobs.values())].map((executor) =>
          Promise.resolve().then(() => executor.shutdown()),
        ),
      ).then((results) => {
        const failures = results.flatMap((result) =>
          result.status === 'rejected' ? [result.reason as unknown] : [],
        );
        if (failures.length > 0) {
          throw new AggregateError(
            failures,
            'Some jobs executors failed to shut down.',
          );
        }
      });
      return shutdownPromise;
    },
  };
}
