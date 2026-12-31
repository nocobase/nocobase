import { notificationServiceToken } from '@nocobase/notification';
import { chunked } from '../batches.js';
import { cleanOrphanAttachments } from '../documents/attachments.js';
import {
  userScopeServiceToken,
  userRoleScopeRegistryToken,
} from '@nocobase/app-plugin-users/server/tokens';
import { hasErrors } from '../../shared/definition/problems.js';
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import { VERSION_TOPIC, type VersionChange } from '../../shared/names.js';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { authorizationToken } from '@nocobase/app-plugin-authorization';

import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApprovalActions } from '../engine/actions.js';
import { ApprovalNoticeExtensions } from '../notifications/extensions.js';
import {
  registerApprovalNoticeKinds,
  configuredNoticeChannels,
} from '../notifications/register.js';
import { databaseManagerToken } from '@nocobase/db';
import {
  createRepositoryLifecycleStore,
  LifecycleRuntime,
  type EffectDefinition,
  type LifecycleLogger,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

import { COLLECTIONS, MEMBER_SET, PACKAGE_NAME } from '../../shared/names.js';
import {
  documentLifecycle,
  type ApprovalLifecycleHooks,
  type ApprovalLifecycleTypes,
} from '../documents/lifecycle.js';
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import type { LockRunner } from '../lock.js';
import { ApprovalFunctions } from '../code/functions.js';
import {
  ApprovalHookRuntime,
  type HookConnectionAdapter,
} from '../code/hook-runtime.js';
import { FlowCompiler } from '../compiler/index.js';
import { loadCheckContext } from '../definitions/check-context.js';
import { ApprovalDefinitionsService } from '../definitions/service.js';
import { ApprovalDocuments } from '../documents/service.js';
import { ApprovalViews } from '../documents/views.js';
import { ApprovalEngine, type ApprovalNotifier } from '../engine/engine.js';
import {
  activeUserIds,
  createPeopleDirectory,
  type ApprovalPeopleDirectory,
} from '../engine/people.js';
import { ApprovalManagement } from '../definitions/management.js';
import { ApprovalPackages } from '../definitions/packages.js';
import { ApprovalFlowsError } from '../errors.js';
import {
  createApprovalNotifier,
  documentUrl,
  readNoticeTemplates,
} from '../notifications/index.js';
import { businessResource } from '../../shared/access.js';
import {
  approvalActionsToken,
  approvalDefinitionsServiceToken,
  approvalDocumentsToken,
  approvalEngineToken,
  approvalExtensionsToken,
  approvalFunctionsToken,
  approvalNoticeExtensionsToken,
  approvalViewsToken,
  approvalLifecycleRuntimeToken,
  approvalLocalSyncToken,
  approvalLockRunnerToken,
  approvalManagementToken,
  approvalPackagesToken,
  approvalsConfigToken,
} from '../tokens.js';

/** How often triggers are swept. */
export const SWEEP_MS: number = 60_000;

/** How long an operation waits for a lock another instance holds before answering `APPROVAL_BUSY`. */
const LOCK_WAIT_MS = 10_000;

/** The lifecycle runtime, with the documents' lifecycle, and the hooks the engine installs into it. */
export class ApprovalLifecycles {
  private current: ApprovalLifecycleHooks = {};

  public constructor(
    public readonly runtime: LifecycleRuntime,
    public readonly outbox: HookConnectionAdapter | undefined,
    outboxEffect: EffectDefinition<ApprovalLifecycleTypes> | undefined,
    private readonly dispatch?: (id: string) => Promise<void>,
  ) {
    runtime.register(documentLifecycle(() => this.current, outboxEffect));
  }

  public async dispatchEffect(id: string): Promise<void> {
    if (this.dispatch) await this.dispatch(id);
    else await this.runtime.runEffect(id);
  }

  public get hooks(): ApprovalLifecycleHooks {
    return this.current;
  }

  /** Installs the engine's hooks; the lifecycle reads them when it runs. */
  public install(hooks: ApprovalLifecycleHooks): void {
    this.current = hooks;
  }
}

export class ApprovalFlowsRuntimeProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${PACKAGE_NAME}/runtime`;
  private jobs: LifecycleJobs | undefined;
  private releaseVersionTopic: (() => void) | undefined;
  private announceVersion:
    ((change: VersionChange) => Promise<void>) | undefined;
  private releaseKinds: (() => void) | undefined;
  private notifier: ApprovalNotifier | undefined;
  private noticeDocumentUrl: string | undefined;
  private noticeChannels?: () => ReturnType<typeof configuredNoticeChannels>;
  private directory: ApprovalPeopleDirectory | undefined;

  public override register(): void {
    const { container } = this.app;
    container.singleton(
      approvalNoticeExtensionsToken,
      () => new ApprovalNoticeExtensions(),
    );
    container.singleton(
      approvalActionsToken,
      () =>
        new ApprovalActions(container.resolve(approvalNoticeExtensionsToken)),
    );
    container.singleton(approvalLockRunnerToken, () => this.lock());
    container.singleton(approvalFunctionsToken, () => new ApprovalFunctions());
    container.singleton(approvalLifecycleRuntimeToken, () => {
      const runtime = new LifecycleRuntime({
        store: createRepositoryLifecycleStore(
          container.resolve(databaseManagerToken),
          {
            collections: {
              transitions: COLLECTIONS.transitions,
              effectRuns: COLLECTIONS.effectRuns,
            },
          },
        ),
        ...(this.effectJobs() ? { dispatcher: this.effectJobs() } : {}),
        logger: this.logger(),
      });
      const extensions = container.has(approvalExtensionsToken)
        ? container.resolve(approvalExtensionsToken)
        : undefined;
      const outbox = extensions?.hookAdapter?.();
      const outboxEffect = outbox?.effect(
        container.resolve(approvalFunctionsToken).deliveryHandler(container),
      );
      const dispatch = async (id: string): Promise<void> => {
        const jobs = this.effectJobs();
        if (jobs) await jobs.dispatch(id, { runAfter: null });
        else await runtime.runEffect(id);
      };
      return new ApprovalLifecycles(runtime, outbox, outboxEffect, dispatch);
    });
    container.singleton(approvalDefinitionsServiceToken, () => {
      const config = container.resolve(approvalsConfigToken);
      const extensions = container.has(approvalExtensionsToken)
        ? container.resolve(approvalExtensionsToken)
        : undefined;
      return new ApprovalDefinitionsService({
        database: container.resolve(databaseManagerToken),
        compiler: new FlowCompiler(),
        lock: this.lock(),
        checkContext: () => loadCheckContext(this.app),
        envFile: config.env.file,
        extensions,
        ...(extensions?.uiCode?.problems
          ? { uiProblems: extensions.uiCode.problems }
          : {}),
        changed: (event) => this.announceVersion?.(event),
      });
    });
    container.singleton(approvalEngineToken, () => {
      const database = container.resolve(databaseManagerToken);
      const logger = this.logger();
      const defaultLocale = this.app.config.get<{ defaultLocale?: string }>(
        'i18n',
      )?.defaultLocale;
      const extensions = container.has(approvalExtensionsToken)
        ? container.resolve(approvalExtensionsToken)
        : undefined;
      return new ApprovalEngine({
        roleScopes: container.resolve(userRoleScopeRegistryToken),
        extensions,
        actions: container.resolve(approvalActionsToken),
        database,
        ...(defaultLocale ? { defaultLocale } : {}),
        timeZone: container.resolve(approvalsConfigToken).timeZone,
        ...(logger ? { logger } : {}),
        hookRuntime: new ApprovalHookRuntime({
          reserved: extensions?.reservedHookCollections,
          functions: container.resolve(approvalFunctionsToken),
          container,
          outbox: container.resolve(approvalLifecycleRuntimeToken).outbox,
          ...(defaultLocale ? { defaultLocale } : {}),
          ...(logger ? { logger } : {}),
        }),
        runtime: container.resolve(approvalLifecycleRuntimeToken).runtime,
        definitions: container.resolve(approvalDefinitionsServiceToken),
        notifier: () => this.notifier,
        people: this.people(),
        deleteAttachment: (file) =>
          container.resolve(driveManagerToken).use(file.disk).delete(file.key),
      });
    });
    container.singleton(approvalViewsToken, () => {
      const extensions = container.has(approvalExtensionsToken)
        ? container.resolve(approvalExtensionsToken)
        : undefined;
      return new ApprovalViews({
        defaultLocale:
          this.app.config.get<{ defaultLocale?: string }>('i18n')
            ?.defaultLocale ?? 'en-US',
        database: container.resolve(databaseManagerToken),
        engine: container.resolve(approvalEngineToken),
        definitions: container.resolve(approvalDefinitionsServiceToken),
        rolesOf: (ids) => this.rolesOf(ids),
        extensions,
        ...(extensions?.uiCode?.service
          ? { uiCode: extensions.uiCode.service() }
          : {}),
      });
    });
    container.singleton(approvalManagementToken, () => {
      const config = container.resolve(approvalsConfigToken);
      const extensions = container.has(approvalExtensionsToken)
        ? container.resolve(approvalExtensionsToken)
        : undefined;
      const database = this.app.config.get<{
        connections?: Readonly<Record<string, unknown>>;
      }>('database');
      const defaultLocale = this.app.config.get<{ defaultLocale?: string }>(
        'i18n',
      )?.defaultLocale;
      return new ApprovalManagement({
        functions: container.resolve(approvalFunctionsToken),
        actions: container.resolve(approvalActionsToken),
        ...(container.has(notificationServiceToken) && {
          readNoticeTemplates: (events: readonly string[]) =>
            readNoticeTemplates(
              container.resolve(notificationServiceToken).templates,
              events,
            ),
        }),
        noticeDocumentUrl: () => this.noticeDocumentUrl,
        noticeChannelDisplays: () =>
          Object.fromEntries(this.noticeChannels?.() ?? []),
        noticeExtensions: () => [
          ...(extensions?.notices ?? []),
          ...container.resolve(approvalNoticeExtensionsToken).list(),
        ],
        database: container.resolve(databaseManagerToken),
        definitions: container.resolve(approvalDefinitionsServiceToken),
        lock: this.lock(),
        people: this.people(),
        checkContext: () => loadCheckContext(this.app),
        extensions,
        ...(extensions?.uiCode?.service
          ? { uiCode: extensions.uiCode.service }
          : {}),
        roleMembers: async () => {
          const groups = new Map<string, string[]>();
          if (!container.has(authorizationToken)) return groups;
          const assignments = (
            await container
              .resolve(authorizationToken)
              .permissionSets.listAssignments()
          ).filter((a) => a.subject.type === 'user');
          const active = new Set<string>();
          for (const ids of chunked([
            ...new Set(assignments.map((a) => a.subject.id)),
          ])) {
            for (const id of await activeUserIds(
              ids,
              container.resolve(databaseManagerToken).connection(),
            ))
              active.add(id);
          }
          for (const { permissionSet, subject } of assignments) {
            if (!active.has(subject.id)) continue;
            const members = groups.get(permissionSet) ?? [];
            members.push(subject.id);
            groups.set(permissionSet, members);
          }
          return groups;
        },
        roles: async () => {
          if (!container.has(authorizationToken)) return [];
          const { permissionSets } = container.resolve(authorizationToken);
          return (await permissionSets.list())
            .filter((set) => !permissionSets.protection(set.key)?.hidden)
            .map((set) => ({
              key: set.key,
              ...(set.title === undefined ? {} : { title: set.title }),
            }));
        },
        engine: () => container.resolve(approvalEngineToken),
        deleteAttachment: (file) =>
          container.resolve(driveManagerToken).use(file.disk).delete(file.key),
        logger: this.logger(),
        config: {
          mode: config.mode,
          agent: config.agent,
          ...(database?.connections
            ? { connections: Object.keys(database.connections) }
            : {}),
          ...(defaultLocale ? { defaultLocale } : {}),
          timeZone: config.timeZone,
        },
      });
    });
    container.singleton(approvalPackagesToken, () => {
      const config = container.resolve(approvalsConfigToken);
      return new ApprovalPackages({
        extensions: container.has(approvalExtensionsToken)
          ? container.resolve(approvalExtensionsToken)
          : undefined,
        definitions: container.resolve(approvalDefinitionsServiceToken),
        management: () => container.resolve(approvalManagementToken),
        dir: config.dir,
      });
    });
    container.singleton(approvalDocumentsToken, () => {
      return new ApprovalDocuments({
        database: container.resolve(databaseManagerToken),
        engine: container.resolve(approvalEngineToken),
        views: container.resolve(approvalViewsToken),
        definitions: container.resolve(approvalDefinitionsServiceToken),
      });
    });
  }

  public override async boot(): Promise<void> {
    const files = this.app.container;
    files
      .resolve(approvalLifecycleRuntimeToken)
      .install(files.resolve(approvalEngineToken).hooks());
    if (files.has(realtimeServiceToken)) {
      const realtime = files.resolve(realtimeServiceToken);
      const topic = realtime.defineTopic<VersionChange, 'public'>(
        VERSION_TOPIC,
        {
          audience: 'public',
          authenticated: true,
          authorize: async ({ principal }) => {
            if (!principal || !files.has(authorizationToken)) return false;
            const auth = files.resolve(authorizationToken);
            const identity = { type: 'user', id: principal.userId };
            const subjects = [
              { type: 'authenticated', id: '*' },
              ...(await auth.subjects.resolveFor(identity)),
            ];
            return auth.for({ principal: identity, subjects }).can({
              resource: businessResource('approvalFlows.flows'),
              action: 'view',
            });
          },
        },
      );
      this.releaseVersionTopic = () => topic.close();
      this.announceVersion = (event) => {
        return topic
          .publish(event)
          .then(() => undefined)
          .catch((error: unknown) =>
            this.logger()?.error(
              'Could not announce approval version change.',
              { error },
            ),
          );
      };
    }
    if (files.has(serverFileRepositoryManagerToken))
      files.resolve(serverFileRepositoryManagerToken).registerUsage({
        id: 'approvalFlows.attachments',
        title: {
          key: 'fileUsage',
          ns: PACKAGE_NAME,
          defaultValue: 'Approval attachments',
        },
        plugin: PACKAGE_NAME,
        collection: COLLECTIONS.attachments,
        disk: { default: true },
        download: 'authenticated',
      });
  }

  public override async start(): Promise<void> {
    const { container } = this.app;
    const lifecycles = container.resolve(approvalLifecycleRuntimeToken);

    if (container.has(notificationServiceToken)) {
      const notification = container.resolve(notificationServiceToken);
      const catalog = () => configuredNoticeChannels(this.app, notification);
      this.noticeChannels = catalog;
      this.noticeDocumentUrl = documentUrl(this.app, '123');
      const channels = () => [...catalog().keys()];
      this.releaseKinds = registerApprovalNoticeKinds(
        this.app,
        notification.templates,
        channels,
        this.noticeDocumentUrl,
      );
      this.notifier = createApprovalNotifier(this.app, channels);
    }
    // Share the lifecycle scheduler's setup and shutdown, and one rule across workers.
    if (
      container.has(jobExecutorServiceToken) &&
      container.has(driveManagerToken)
    ) {
      const schedule = container
        .resolve(jobExecutorServiceToken)
        .getScheduleExecutor(PACKAGE_NAME);
      await schedule.addJob({
        name: 'approvalFlows-orphan-attachments',
        options: { every: 3600000 },
        meta: { overlap: 'skip' },
        payload: {},
        execute: () =>
          cleanOrphanAttachments(
            container.resolve(databaseManagerToken).connection(),
            (file) =>
              container
                .resolve(driveManagerToken)
                .use(file.disk)
                .delete(file.key),
            new Date(),
            (file, error) =>
              this.logger()?.warn(
                'Could not remove an expired approval attachment; the next sweep retries it.',
                { error, fileId: file.id, disk: file.disk, key: file.key },
              ),
          ),
      });
    }
    await this.effectJobs()?.start(lifecycles.runtime);
    if (!container.has(approvalLocalSyncToken)) {
      await this.importAtStartup();
    }
  }

  /**
   * Imports the approvals directory after migrations when `import.enabled` is set (versioning.md section 5).
   * Each approval is imported under its lock and skipped when unchanged, so instances starting
   * together make one version. A package with errors, or one that fails, is logged and the others go on.
   */
  private async importAtStartup(): Promise<void> {
    const { container } = this.app;
    const config = container.resolve(approvalsConfigToken);
    const logger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('approval-flows')
      : undefined;
    if (!config.import.enabled) {
      logger?.info({ dir: config.dir }, 'Approval startup import is disabled.');
      return;
    }
    let results;
    let failed = false;
    try {
      results = await container.resolve(approvalPackagesToken).importDirectory({
        startup: true,
        onError: (key, error) => {
          failed = true;
          logger?.error(
            {
              key,
              reason: error instanceof Error ? error.message : String(error),
            },
            'An approval could not be imported.',
          );
        },
      });
    } catch (error) {
      logger?.error(
        {
          reason: error instanceof Error ? error.message : String(error),
          dir: config.dir,
        },
        'Approvals were not imported.',
      );
      return;
    }
    if (!results.length && !failed)
      logger?.warn(
        { dir: config.dir },
        'No approvals found for startup import.',
      );
    for (const result of results) {
      const { key, status, problems, missingEnv: missing, ...details } = result;
      const unused = problems.filter(
        (problem) => problem.code === 'ENV_UNUSED',
      );
      if (unused.length)
        logger?.warn(
          { key, problems: unused },
          'Unused approval assignments were ignored.',
        );
      if (status === 'invalid')
        logger?.error(
          { key, status, problems },
          'An approval in the approvals directory has errors and was not imported.',
        );
      else if (status === 'created' && hasErrors(problems))
        logger?.warn(
          { key, status, ...details, missing, problems },
          'An approval was imported. Fix its problems before using this version.',
        );
      else
        logger?.info(
          { key, status, ...details, missing, problems },
          status === 'created'
            ? 'An approval was imported.'
            : 'Approval version creation was skipped.',
        );
    }
  }

  public override async shutdown(): Promise<void> {
    this.releaseVersionTopic?.();
    this.announceVersion = undefined;
    await this.jobs?.shutdown();
    this.jobs = undefined;
    this.releaseKinds?.();
    this.releaseKinds = undefined;
    this.notifier = undefined;
    delete this.noticeChannels;
  }

  private logger():
    | (LifecycleLogger & {
        info(message: string, details: Record<string, unknown>): void;
      })
    | undefined {
    const { container } = this.app;
    if (!container.has(loggingToken)) return undefined;
    const logger = container.resolve(loggingToken).getLogger('approval-flows');
    return {
      info: (message, details) => logger.info({ details }, message),
      warn: (message, details) => logger.warn({ details }, message),
      error: (message, details) => logger.error({ details }, message),
    };
  }

  /** The effect dispatcher on the application's jobs, created before the runtime that uses it. */
  private effectJobs(): LifecycleJobs | undefined {
    if (this.jobs) return this.jobs;
    const { container } = this.app;
    if (!container.has(jobExecutorServiceToken)) return undefined;
    const executors = container.resolve(jobExecutorServiceToken);
    const logger = this.logger();
    this.jobs = createLifecycleJobs({
      jobs: executors.getJobExecutor(PACKAGE_NAME),
      schedule: executors.getScheduleExecutor(PACKAGE_NAME),
      // Stored with every queued task: keep it stable.
      jobName: 'approvalFlows/effect',
      sweepName: 'approvalFlows-sweep',
      sweepEveryMs: SWEEP_MS,
      onSweep: async () => {
        const extensions = container.has(approvalExtensionsToken)
          ? container.resolve(approvalExtensionsToken)
          : undefined;
        if (!extensions?.sweepTasks.length) return;
        let firstError: Error | undefined;
        for (const task of extensions.sweepTasks) {
          try {
            await task();
          } catch (error) {
            firstError ??=
              error instanceof Error ? error : new Error(String(error));
          }
        }
        if (firstError !== undefined) throw firstError;
      },
      ...(logger ? { logger } : {}),
    });
    return this.jobs;
  }

  /** Role members from the authorization plugin, active people from the users collection. */
  private people(): ApprovalPeopleDirectory {
    if (this.directory) return this.directory;
    const { container } = this.app;
    const database = container.resolve(databaseManagerToken);
    this.directory = createPeopleDirectory({
      connection: () => database.connection(),
      scopes: container.resolve(userScopeServiceToken),
      resolveScope: (conditions, subjectId, _nodeKey, connection) =>
        container.resolve(userScopeServiceToken).resolve(conditions, {
          ...(subjectId ? { subjectId } : {}),
          ...(connection ? { connection } : {}),
        }),
      roleMembers: async (role, connection) => {
        if (!container.has(authorizationToken)) return [];
        const { permissionSets } = container.resolve(authorizationToken);
        const assignments = await (
          connection
            ? permissionSets.withTransaction(connection)
            : permissionSets
        ).listAssignments(role);
        return assignments
          .filter((assignment) => assignment.subject.type === 'user')
          .map((assignment) => assignment.subject.id);
      },
    });
    return this.directory;
  }

  /** The roles each person holds, as permission set keys, without the built-in member set people hold by default. */
  private async rolesOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, readonly string[]>> {
    const roles = new Map<string, string[]>();
    const { container } = this.app;
    if (!ids.length || !container.has(authorizationToken)) return roles;
    const wanted = new Set(ids);
    for (const assignment of await container
      .resolve(authorizationToken)
      .permissionSets.listAssignments())
      if (
        assignment.subject.type === 'user' &&
        wanted.has(assignment.subject.id) &&
        assignment.permissionSet !== MEMBER_SET
      )
        roles.set(assignment.subject.id, [
          ...(roles.get(assignment.subject.id) ?? []),
          assignment.permissionSet,
        ]);
    return roles;
  }

  /** Locks shared by every instance when the concurrency plugin is installed, else none. */
  private lock(): LockRunner {
    const { container } = this.app;
    const loadToken = () =>
      import('@nocobase/app-plugin-concurrency/server')
        .then((m) => m.concurrencyServiceToken)
        .catch((error: NodeJS.ErrnoException) => {
          if (
            error.code === 'ERR_MODULE_NOT_FOUND' &&
            error.message.includes(
              "Cannot find package '@nocobase/app-plugin-concurrency'",
            )
          )
            return undefined;
          throw error;
        });
    let token: ReturnType<typeof loadToken> | undefined;
    return async <T>(name: string, work: () => Promise<T>): Promise<T> => {
      const concurrencyServiceToken = await (token ??= loadToken());
      if (!concurrencyServiceToken || !container.has(concurrencyServiceToken))
        return work();
      const manager = await container
        .resolve(concurrencyServiceToken)
        .getManager();
      const executor = await manager.createSynchronous(name);
      const result = await executor.tryRun(work, LOCK_WAIT_MS);
      if (!result.acquired)
        throw new ApprovalFlowsError(
          'APPROVAL_BUSY',
          'Another change to this approval is in progress.',
          { lock: name },
        );
      return result.value;
    };
  }
}
