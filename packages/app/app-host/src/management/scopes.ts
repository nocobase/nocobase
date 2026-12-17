import { DeploymentCancelledError } from '../deployment-control.js';
/**
 * Scopes on a managed Host: what the management service adds for a control plane with several environments. A scope
 * is one environment. Its sets carry their own revision and replace only its own Apps (an App belongs to one scope),
 * it names the backend its Apps run on with that backend's settings and credentials, and its deployments run at most
 * once per operation ID with their outcome kept in the operation log, which outlives this process.
 *
 * Calls without a scope never reach this class: they behave as they did before scopes existed.
 */
import { createHash, randomUUID } from 'node:crypto';
import { realpath } from 'node:fs/promises';
import path from 'node:path';

import { normalizeRuntimeLogging } from '@nocobase/app-server/logging';
import {
  pruneJournals,
  readJournal,
  type JournalPage,
  type JournalQuery,
} from '@nocobase/logging';

import type { AppRuntimeRegistry } from '../app-registry.ts';
import type { DeploymentLogListener } from '../deployment-log.js';
import { fullErrorMessage } from '../errors.ts';
import { isServiceBackend, type ServiceBackend } from '../service-backend.ts';
import { HostBackups } from './backups.ts';
import {
  deploymentSetPayload,
  validateSetEnvelope,
  type DeploymentIssue,
} from './deployment-set.ts';
import type { ManagedReconciler } from './managed-reconciler.ts';
import {
  MemoryOperationLog,
  assertOperationId,
  assertScopeId,
  type OperationLog,
} from './operation-log.ts';
import {
  IN_PROCESS_BACKEND,
  type ApplyDeploymentSetResult,
  type HostBackendDescription,
  type HostBackup,
  type HostBackupOptions,
  type HostOperationKind,
  type HostRestoreOptions,
  type HostRestoreResult,
  type HostDeploymentSet,
  type HostDeploymentSpec,
  type HostDescription,
  type HostOperation,
  type HostScope,
  type HostScopeCheck,
  type HostStatus,
  type HostStatusQuery,
} from './types.ts';

/** The scope an operation of an unscoped deployment is recorded under. */
export const UNSCOPED = '_';

const APP_ID = /^[a-zA-Z0-9_-]+$/;

export type HostManagementErrorCode =
  | 'APP_OWNED_BY_OTHER_SCOPE'
  | 'BACKEND_UNAVAILABLE'
  | 'INVALID_SCOPE'
  | 'HOST_DRAINING'
  | 'DEPLOYMENT_SET_INVALID'
  | 'DEPLOYMENT_SET_REVISION_CONFLICT'
  | 'APP_NOT_FOUND'
  | 'BACKUP_NOT_FOUND'
  | 'BACKUP_UNSUPPORTED'
  | 'BACKUP_RETENTION_UNSUPPORTED'
  | 'BACKUP_COMMAND_UNAVAILABLE'
  | 'POSTGRES_SCHEMA_BACKUP_REQUIRED'
  | 'KINGBASE_SCHEMA_BACKUP_REQUIRED'
  | 'BACKUP_FAILED'
  | 'BACKUP_INCOMPLETE'
  | 'BACKUP_ARTIFACT_MISMATCH'
  | 'BACKUP_CONFIG_INVALID'
  | 'BACKUP_CONFIG_MISMATCH'
  | 'RESTORE_CONFIG_MISSING'
  | 'OPERATION_CONFLICT';

/** An operation under way, by scope and operation ID. */
interface RunningOperation extends OperationIdentity {
  readonly promise: Promise<unknown>;
}

/** What one operation ID stands for: its kind, its App and, for a backup or restore, what it was asked to do. */
interface OperationIdentity {
  readonly kind: HostOperationKind;
  readonly appId: string;
  /** A digest of the request's parameters (`requestDigest`); absent for deployments and older records. */
  readonly request?: string;
}

/**
 * How far a previous run of an operation got (`previous`), and how to record a step done (`save`) so that a run
 * after the Host restarted does not repeat it, such as a restore's data put back before its App was redeployed.
 */
export interface OperationCheckpoint {
  readonly previous: { readonly name: string; readonly result: unknown } | null;
  save(name: string, result: unknown): Promise<void>;
}

function assertSameOperation(
  operationId: string,
  existing: OperationIdentity,
  { kind, appId, request }: OperationIdentity,
): void {
  if (existing.kind !== kind)
    throw new HostManagementError(
      `Operation "${operationId}" is a ${existing.kind}, not a ${kind}`,
      'OPERATION_CONFLICT',
    );
  if (existing.appId !== appId)
    throw new HostManagementError(
      `Operation "${operationId}" belongs to App "${existing.appId}"`,
      'OPERATION_CONFLICT',
    );
  if (existing.request && request && existing.request !== request)
    throw new HostManagementError(
      `Operation "${operationId}" was asked with other parameters (another backup, checksum or deployment); use a new operation ID for a different ${kind}`,
      'OPERATION_CONFLICT',
    );
}

/**
 * A digest of what a backup or restore was asked to do, kept with its operation so that the same ID asked with other
 * parameters is refused rather than answered or continued with the first ones. The scope is left out: its credentials
 * may rotate between retries without changing what the operation does.
 */
export function requestDigest(value: unknown): string {
  return createHash('sha256').update(canonicalJson(value)).digest('hex');
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.keys(value)
      .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`,
      )
      .join(',')}}`;
  return JSON.stringify(value ?? null);
}

/**
 * An error with a stable code, which the IPC channel carries to the caller. A failed backup or restore carries the
 * code its command reported (`RESTORE_APP_RUNNING`, a database tool's failure) and what the command said about it.
 */

export class HostManagementError extends Error {
  constructor(
    message: string,
    public readonly code: HostManagementErrorCode | (string & {}),
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HostManagementError';
  }
}

interface ScopeState {
  scope: HostScope;
  key: string;
  /** The revision of the last set applied, 0 before any. */
  revision: number;
  lastSet: string | null;
}

export interface ManagedScopesOptions {
  readonly reconciler: ManagedReconciler;
  readonly registry: AppRuntimeRegistry;
  /** Where Apps keep their data; in-process runtime logs are read from `<appId>/storage/logs`. */
  readonly appVolumesDir: string;
  readonly operations?: OperationLog;
  readonly hostId?: string;
  readonly now?: () => number;
}

export class ManagedScopes {
  private readonly scopes = new Map<string, ScopeState>();
  /** Which scope each App belongs to. */
  private readonly owners = new Map<string, string>();
  /**
   * Operations under way by scope and operation ID: deployments, backups and restores share the operation log, so one
   * ID names one operation of one kind for one App. A key is taken before anything is awaited, so two requests with
   * the same ID never both run.
   */
  private readonly running = new Map<string, RunningOperation>();
  private readonly backups: HostBackups;
  private readonly operations: OperationLog;
  private readonly hostId: string;
  private readonly now: () => number;
  private draining = false;

  constructor(private readonly options: ManagedScopesOptions) {
    this.operations = options.operations ?? new MemoryOperationLog();
    this.hostId = options.hostId ?? randomUUID();
    this.now = options.now ?? Date.now;
    this.backups = new HostBackups({
      reconciler: options.reconciler,
      registry: options.registry,
      volumesDir: options.appVolumesDir,
      now: this.now,
    });
  }

  describe(mode: HostDescription['mode']): HostDescription {
    const backends: HostBackendDescription[] = [];
    for (const backend of this.options.registry.listBackends()) {
      if (backend.kind === 'in-process')
        backends.push({
          name: IN_PROCESS_BACKEND,
          kind: 'in-process',
          capabilities: {
            onDemand: true,
            rollout: 'stop-first',
            images: false,
            backup: true,
            keepBackupsOnPurge: true,
            logs: true,
            urlModes: ['path'],
            liveConfigReload: true,
          },
          configSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
        });
      else if (isServiceBackend(backend))
        backends.push({
          name: backend.name,
          kind: backend.kind,
          capabilities: { ...backend.capabilities },
          configSchema: backend.configSchema,
          ...(backend.secretSchema
            ? { secretSchema: backend.secretSchema }
            : {}),
        });
    }
    return {
      mode,
      hostId: this.hostId,
      backends,
      capabilities: {
        partialRestore: true,
        configPublish: 2,
        configStatus: true,
        appRestart: true,
      },
    };
  }

  async check(scope: HostScope): Promise<HostScopeCheck> {
    try {
      const backend = this.backendOf(scope);
      try {
        validateScope(scope, backend);
      } catch (error) {
        // Settings that cannot work, as opposed to a platform that does not answer.
        return {
          ok: false,
          message: errorMessage(error),
          details: { invalidSettings: true },
        };
      }
      if (!backend) {
        const status = this.options.reconciler.getStatus();
        return {
          ok: true,
          details: { apps: status.deployments.length, ready: status.ready },
        };
      }
      // Unsaved settings are tried under a scope of their own, so a running scope keeps its connection.
      const probe = `__check-${randomUUID()}`;
      await backend.bindScope({
        scopeId: probe,
        config: scope.backendConfig ?? {},
        secret: scope.secret ?? null,
      });
      try {
        return await backend.check(probe);
      } finally {
        await backend.releaseScope?.(probe);
      }
    } catch (error) {
      return { ok: false, message: errorMessage(error) };
    }
  }

  async applySet(
    set: HostDeploymentSet,
    restoring: boolean,
  ): Promise<ApplyDeploymentSetResult> {
    if (restoring && set.partial === true) return this.restorePartialSet(set);
    this.assertAccepting();
    const scope = set.scope!;
    const state = await this.bind(scope);
    this.assertAccepting();
    if (!Number.isSafeInteger(set.revision) || set.revision < 1)
      throw new Error(
        'Deployment set revision must be a positive safe integer',
      );
    if (!Array.isArray(set.deployments))
      throw new Error('Deployment set deployments must be an array');
    const specs = set.deployments.map((spec) => ({ ...spec, scope }));
    this.assertOwnership(
      scope.id,
      specs.map((spec) => spec.appId),
    );
    const payload = deploymentSetPayload(set, restoring);
    if (
      set.revision < state.revision ||
      (set.revision === state.revision && payload === state.lastSet)
    )
      return {
        accepted: false,
        revision: state.revision,
        status: this.status({ scope: scope.id }),
      };
    if (set.revision === state.revision)
      throw new Error(
        `Deployment set revision ${set.revision} of scope "${scope.id}" cannot be changed`,
      );
    const wanted = new Set(specs.map((spec) => spec.appId));
    const remove = [...this.owners]
      .filter(([appId, owner]) => owner === scope.id && !wanted.has(appId))
      .map(([appId]) => appId);
    for (const spec of specs) this.assertBackend(spec);
    await this.options.reconciler.reconcileScope({
      deployments: specs,
      remove,
      restoring,
    });
    for (const appId of remove) this.owners.delete(appId);
    for (const spec of specs) this.owners.set(spec.appId, scope.id);
    state.revision = set.revision;
    state.lastSet = payload;
    return {
      accepted: true,
      revision: state.revision,
      status: this.status({ scope: scope.id }),
    };
  }

  private restorePartialSet(
    set: HostDeploymentSet,
  ): Promise<ApplyDeploymentSetResult> {
    this.assertAccepting();
    validateSetEnvelope(set, true);
    const scope = set.scope!;
    return this.options.reconciler.restorePartialScope(
      scope,
      async (reconcile) => {
        this.assertAccepting();
        const state = await this.bind(scope, true);
        this.assertAccepting();
        const payload = deploymentSetPayload(set, true);
        if (
          set.revision < state.revision ||
          (set.revision === state.revision && payload === state.lastSet)
        ) {
          return {
            accepted: false,
            revision: state.revision,
            status: this.status({ scope: scope.id }),
            rejected: [],
          };
        }
        if (set.revision === state.revision) {
          throw new HostManagementError(
            `Deployment set revision ${set.revision} of scope "${scope.id}" cannot be changed`,
            'DEPLOYMENT_SET_REVISION_CONFLICT',
          );
        }
        const owned = [...this.owners]
          .filter(([, owner]) => owner === scope.id)
          .map(([appId]) => appId);
        const { deployments, rejected, removed } = await reconcile(
          set.deployments,
          set.rotationRecovery === true ? [] : owned,
          (spec) =>
            this.ownershipIssue(scope.id, spec.appId) ??
            this.backendIssue(spec, scope),
        );
        for (const appId of removed) this.owners.delete(appId);
        for (const spec of deployments) this.owners.set(spec.appId, scope.id);
        state.revision = set.revision;
        state.lastSet = payload;
        return {
          accepted: true,
          revision: state.revision,
          status: this.status({ scope: scope.id }),
          rejected,
        };
      },
    );
  }

  /**
   * Deploys one App of a scope at most once per operation ID: a repeat answers the recorded outcome, a concurrent one
   * waits for the first.
   */
  async applyDeployment(
    spec: HostDeploymentSpec,
    listener: DeploymentLogListener | undefined,
    beforeRun?: () => void,
  ): Promise<HostStatus> {
    this.assertAccepting();
    const scope = spec.scope!;
    const state = await this.bind(scope);
    this.assertAccepting();
    const scoped = { ...spec, scope };
    this.assertOwnership(scope.id, [spec.appId]);
    this.assertBackend(scoped);
    if (!spec.operationId) {
      beforeRun?.();
      return await this.run(state, scoped, listener);
    }
    assertOperationId(spec.operationId);
    const identity = { kind: 'deployment' as const, appId: spec.appId };
    return await this.once(scope.id, spec.operationId, identity, async () => {
      const recorded = await this.recorded(
        scope.id,
        spec.operationId!,
        identity,
      );
      if (recorded?.state === 'cancelled') throw new DeploymentCancelledError();
      this.assertAccepting();
      if (
        recorded &&
        recorded.state !== 'running' &&
        recorded.state !== 'queued' &&
        !(
          spec.retryCapacity &&
          recorded.state === 'failed' &&
          recorded.status?.errorCode === 'APP_CAPACITY_EXCEEDED'
        )
      ) {
        const status = this.status({ scope: scope.id });
        if (recorded.state !== 'failed') return status;
        // A restore or a later deployment can be running now; that must not turn this recorded failure green.
        const failure = recorded.status ?? {
          id: spec.id,
          appId: spec.appId,
          desiredState: spec.desiredState,
          observedState: 'failed' as const,
          revision: status.desiredRevision,
          cacheHit: null,
          app: null,
          error: recorded.error ?? 'The recorded deployment failed.',
        };
        return {
          ...status,
          deployments: [
            ...status.deployments.filter((item) => item.appId !== spec.appId),
            failure,
          ],
        };
      }
      return await this.record(scope.id, scoped, () => {
        beforeRun?.();
        return this.run(state, scoped, listener);
      });
    });
  }

  /** Records an unscoped deployment's outcome too, so `getOperation` answers it; it is not deduplicated. */
  async recordUnscoped(
    spec: HostDeploymentSpec,
    work: () => Promise<HostStatus>,
  ): Promise<HostStatus> {
    if (!spec.operationId) return await work();
    assertOperationId(spec.operationId);
    return await this.record(UNSCOPED, spec, work);
  }

  async startDeployment(
    spec: HostDeploymentSpec,
    start: (spec: HostDeploymentSpec) => Promise<HostStatus>,
  ): Promise<HostStatus> {
    this.assertAccepting();
    const scope = spec.scope!;
    await this.bind(scope);
    this.assertAccepting();
    this.assertOwnership(scope.id, [spec.appId]);
    const scoped = { ...spec, scope };
    this.assertBackend(scoped);
    const status = await start(scoped);
    this.owners.set(spec.appId, scope.id);
    return status;
  }

  /** Backs an App up at most once per operation ID (see `HostBackups.create`). */
  async createBackup(
    appId: string,
    options: HostBackupOptions,
  ): Promise<HostBackup> {
    const scopeId = await this.taskScope(appId, options.scope);
    return await this.task(
      'backup',
      scopeId,
      appId,
      options.operationId,
      requestDigest({
        offline: options.offline === true,
        filesOnly: options.filesOnly || undefined,
      }),
      () =>
        this.backups.create(appId, options.operationId, {
          offline: options.offline,
          filesOnly: options.filesOnly,
        }),
    );
  }

  /** Restores an App's backup at most once per operation ID (see `HostBackups.restore`). */
  async restoreBackup(
    appId: string,
    options: HostRestoreOptions,
  ): Promise<HostRestoreResult> {
    const scopeId = await this.taskScope(appId, options.scope);
    const deployment = options.scope
      ? { ...options.deployment, scope: options.scope }
      : options.deployment;
    const { scope: _scope, ...target } = options.deployment;
    return await this.task(
      'restore',
      scopeId,
      appId,
      options.operationId,
      requestDigest({
        backupId: options.backupId,
        sha256: options.sha256 ?? null,
        filesOnly: options.filesOnly || undefined,
        deployment: target,
      }),
      (checkpoint) => {
        // Checked once the ID is known to be new or this same request: a retry with another backend conflicts.
        if (options.scope) this.assertBackend(deployment);
        return this.backups.restore(appId, {
          backupId: options.backupId,
          sha256: options.sha256,
          filesOnly: options.filesOnly,
          deployment,
          operationId: options.operationId,
          checkpoint,
          deploy: async (spec) => {
            if (options.scope) this.owners.set(appId, options.scope.id);
            await this.options.reconciler.applyDeployment(spec);
            return this.status({ appIds: [appId] });
          },
        });
      },
    );
  }

  /** Removes an App's backup; false when it had none by that ID. */
  async deleteBackup(
    appId: string,
    backupId: string,
    scope: HostScope | undefined,
  ): Promise<{ deleted: boolean }> {
    await this.taskScope(appId, scope);
    return { deleted: await this.backups.delete(appId, backupId) };
  }

  async removeDeploymentKeepingBackups(
    appId: string,
    scope: HostScope | undefined,
  ): Promise<HostStatus> {
    await this.taskScope(appId, scope);
    const status = await this.options.reconciler.removeDeployment(appId, {
      keepBackups: true,
      ...(scope ? { scopeId: scope.id, backend: this.backendOf(scope) } : {}),
    });
    this.forget(appId);
    return status;
  }

  /** Whether a backup or restore is under way. */
  isBusy(): boolean {
    return [...this.running.values()].some(
      (operation) => operation.kind !== 'deployment',
    );
  }

  async getOperation(
    operationId: string,
    scope: HostScope | undefined,
  ): Promise<HostOperation | null> {
    assertOperationId(operationId);
    const scopeId = scope?.id ?? UNSCOPED;
    assertScopeId(scopeId);
    const operation = await this.operations.get(scopeId, operationId);
    if (operation?.state === 'queued') {
      const progress = this.options.reconciler.deploymentProgress(
        operationId,
        operation.appId,
        scope?.id,
      );
      if (progress && progress.state !== 'queued')
        return { ...operation, state: 'running' };
    }
    return operation;
  }

  /** The Host's status, narrowed to one scope's Apps or to some Apps. */
  status(query: HostStatusQuery = {}): HostStatus {
    const status = this.options.reconciler.getStatus();
    const state = query.scope ? this.scopes.get(query.scope) : undefined;
    const deployments = status.deployments.filter(
      (deployment) =>
        (!query.scope || this.owners.get(deployment.appId) === query.scope) &&
        (!query.appIds || query.appIds.includes(deployment.appId)),
    );
    return {
      ...status,
      hostId: this.hostId,
      deployments,
      ...(state
        ? { scope: { id: state.scope.id, revision: state.revision } }
        : {}),
    };
  }

  /** An App's runtime log: its log files for an in-process App, what its backend keeps for an external one. */
  async logs(appId: string, query: JournalQuery): Promise<JournalPage> {
    if (!APP_ID.test(appId)) throw new Error('Invalid app ID');
    const definition = this.options.registry.definition(appId);
    if (definition && definition.backend !== 'in-process') {
      const backend = this.options.registry.backendOf(definition);
      if (!backend || !isServiceBackend(backend))
        throw new HostManagementError(
          `App backend "${definition.backend}" is not available on this host`,
          'BACKEND_UNAVAILABLE',
        );
      return await backend.logs(definition, query);
    }
    const directory = await this.logsDirectory(appId);
    const policy = normalizeRuntimeLogging(
      this.options.reconciler.specOf(appId)?.logging,
    ).file;
    await pruneJournals(directory, {
      retentionDays: policy?.retentionDays ?? 7,
      maxSizeMB: policy?.maxTotalSizeMB ?? 500,
    });
    return await readJournal(directory, query);
  }

  /** Forgets a removed App's scope. */
  forget(appId: string): void {
    this.owners.delete(appId);
  }

  /** Refuses an App of another scope. */
  assertOwnership(scopeId: string, appIds: readonly string[]): void {
    for (const appId of appIds) {
      const issue = this.ownershipIssue(scopeId, appId);
      if (issue) throw new HostManagementError(issue.error, issue.errorCode);
    }
  }

  ownershipIssue(scopeId: string, appId: string): DeploymentIssue | undefined {
    const owner = this.owners.get(appId);
    if (owner && owner !== scopeId) {
      return {
        errorCode: 'APP_OWNED_BY_OTHER_SCOPE',
        error: `App "${appId}" belongs to scope "${owner}" on this Host`,
      };
    }
  }

  /**
   * Stops taking changes and waits (bounded) for the deployments under way, so that they record their outcome before
   * the process exits. Reads keep working.
   */
  async drain(
    timeoutMs: number,
    pendingHostChange?: Promise<unknown>,
  ): Promise<void> {
    this.draining = true;
    const running = [...this.running.values()].map(
      (operation): Promise<unknown> => operation.promise,
    );
    if (pendingHostChange) running.push(pendingHostChange);
    if (!running.length) return;
    await Promise.race([
      Promise.allSettled(running),
      new Promise((resolve) => {
        setTimeout(resolve, timeoutMs).unref?.();
      }),
    ]);
  }

  assertAccepting(): void {
    if (this.draining || this.options.registry.isRotating())
      throw new HostManagementError(
        'The Host is shutting down and takes no more changes',
        'HOST_DRAINING',
      );
  }

  async close(): Promise<void> {
    this.draining = true;
    const closing: Promise<void>[] = [];
    for (const backend of this.options.registry.listBackends())
      if (isServiceBackend(backend) && backend.close)
        closing.push(backend.close());
    await Promise.allSettled(closing);
  }

  // ---------------------------------------------------------------------------------------------------------------

  /** The scope a backup task is recorded under, with the App checked to be that scope's. */
  private async taskScope(
    appId: string,
    scope: HostScope | undefined,
  ): Promise<string> {
    this.assertAccepting();
    if (!scope) return UNSCOPED;
    await this.bind(scope);
    this.assertAccepting();
    this.assertOwnership(scope.id, [appId]);
    return scope.id;
  }

  /**
   * Runs a backup or restore at most once per operation ID, with its outcome recorded before and after: a repeat
   * answers the recorded result (or failure, or cancellation), a concurrent one waits for the first, and one the previous Host process
   * left unfinished (`interrupted`) runs again.
   */
  private async task<T>(
    kind: HostOperationKind,
    scopeId: string,
    appId: string,
    operationId: string,
    request: string,
    work: (checkpoint: OperationCheckpoint) => Promise<T>,
  ): Promise<T> {
    assertOperationId(operationId);
    const identity = { kind, appId, request };
    return await this.once(scopeId, operationId, identity, async () => {
      const recorded = await this.recorded(scopeId, operationId, identity);
      if (recorded?.state === 'succeeded') return recorded.result as T;
      if (recorded?.state === 'cancelled') throw new DeploymentCancelledError();
      if (recorded?.state === 'failed')
        throw new HostManagementError(
          recorded.error ?? `The recorded ${kind} failed`,
          recorded.errorCode ?? 'BACKUP_FAILED',
          recorded.errorDetails,
        );
      this.assertAccepting();
      const base = {
        operationId,
        scopeId,
        appId,
        kind,
        request,
        status: null,
        startedAt: new Date(this.now()).toISOString(),
      } as const;
      await this.operations.put({
        ...base,
        state: 'running',
        error: null,
        finishedAt: null,
        // What a previous run got done stays, so a retry continues from there.
        ...(recorded?.checkpoint
          ? { checkpoint: recorded.checkpoint, result: recorded.result }
          : {}),
      });
      // The last step done, by this run or a previous one: a failed or cancelled record keeps it, so the control
      // plane knows, for instance, that a restore's data is already back although its App did not come up.
      let reached: { name: string; result: unknown } | null =
        recorded?.checkpoint
          ? { name: recorded.checkpoint, result: recorded.result }
          : null;
      const checkpoint: OperationCheckpoint = {
        previous: reached,
        save: async (name, result) => {
          // Known before it is written: a step done stays on the final record even when writing it here fails.
          reached = { name, result };
          await this.operations.put({
            ...base,
            state: 'running',
            error: null,
            finishedAt: null,
            checkpoint: name,
            result,
          });
        },
      };
      try {
        const result = await work(checkpoint);
        await this.operations.put({
          ...base,
          state: 'succeeded',
          result,
          error: null,
          finishedAt: new Date(this.now()).toISOString(),
        });
        return result;
      } catch (error) {
        const coded = error as { code?: unknown; details?: unknown };
        await this.operations.put({
          ...base,
          state:
            error instanceof DeploymentCancelledError ? 'cancelled' : 'failed',
          ...(reached
            ? { checkpoint: reached.name, result: reached.result }
            : {}),
          error: fullErrorMessage(error),
          ...(typeof coded?.code === 'string' ? { errorCode: coded.code } : {}),
          ...(coded?.details !== undefined
            ? { errorDetails: coded.details }
            : {}),
          finishedAt: new Date(this.now()).toISOString(),
        });
        throw error;
      }
    });
  }

  /**
   * Runs `work` unless the same scope and operation ID is under way, whose outcome a repeat then shares, provided it
   * asks for the same kind of operation on the same App. The key is taken synchronously, before anything is awaited.
   */
  private async once<T>(
    scopeId: string,
    operationId: string,
    identity: OperationIdentity,
    work: () => Promise<T>,
  ): Promise<T> {
    const key = `${scopeId}\u0000${operationId}`;
    const running = this.running.get(key);
    if (running) {
      assertSameOperation(operationId, running, identity);
      return (await running.promise) as T;
    }
    const promise = work();
    this.running.set(key, { ...identity, promise });
    try {
      return await promise;
    } finally {
      if (this.running.get(key)?.promise === promise) this.running.delete(key);
    }
  }

  /** The operation log's record of an ID, refused when it names another kind of operation or another App. */
  private async recorded(
    scopeId: string,
    operationId: string,
    identity: OperationIdentity,
  ): Promise<HostOperation | null> {
    const recorded = await this.operations.get(scopeId, operationId);
    if (recorded)
      assertSameOperation(
        operationId,
        {
          kind: recorded.kind ?? 'deployment',
          appId: recorded.appId,
          request: recorded.request,
        },
        identity,
      );
    return recorded;
  }

  private async run(
    state: ScopeState,
    spec: HostDeploymentSpec,
    listener: DeploymentLogListener | undefined,
  ): Promise<HostStatus> {
    // The App is the scope's from now on, also when this first deployment fails: its status says so.
    this.owners.set(spec.appId, state.scope.id);
    await this.options.reconciler.applyDeployment(spec, listener);
    return this.status({ scope: state.scope.id });
  }

  /** Runs a deployment with its outcome recorded before and after. */
  private async record(
    scopeId: string,
    spec: HostDeploymentSpec,
    work: () => Promise<HostStatus>,
  ): Promise<HostStatus> {
    const base = {
      operationId: spec.operationId!,
      scopeId,
      appId: spec.appId,
      startedAt: new Date(this.now()).toISOString(),
    } as const;
    await this.operations.put({
      ...base,
      state: 'queued',
      status: null,
      error: null,
      finishedAt: null,
    });
    try {
      const status = await work();
      const deployed =
        status.deployments.find(
          (deployment) => deployment.appId === spec.appId,
        ) ?? null;
      const ok = deployed !== null && deployed.observedState !== 'failed';
      await this.operations.put({
        ...base,
        state: ok ? 'succeeded' : 'failed',
        status: deployed,
        error: ok
          ? null
          : (deployed?.error ?? 'The Host did not report the deployment.'),
        finishedAt: new Date(this.now()).toISOString(),
      });
      return status;
    } catch (error) {
      await this.operations.put({
        ...base,
        state:
          error instanceof DeploymentCancelledError ? 'cancelled' : 'failed',
        status: null,
        error: fullErrorMessage(error),
        finishedAt: new Date(this.now()).toISOString(),
      });
      throw error;
    }
  }

  /** The scope's state, (re)bound when the Host does not know it or its backend settings changed. */
  private async bind(scope: HostScope, partial = false): Promise<ScopeState> {
    validateScopeShape(scope, partial);
    const backend = this.backendOf(scope);
    validateScope(scope, backend);
    const key = JSON.stringify([
      scope.backend ?? IN_PROCESS_BACKEND,
      scope.backendConfig ?? {},
      scope.secret ?? null,
    ]);
    const current = this.scopes.get(scope.id);
    if (current && current.key === key) return current;
    if (
      current &&
      (current.scope.backend ?? IN_PROCESS_BACKEND) !==
        (scope.backend ?? IN_PROCESS_BACKEND) &&
      [...this.owners.values()].includes(scope.id)
    )
      throw new HostManagementError(
        `Scope "${scope.id}" runs its Apps on the "${current.scope.backend ?? IN_PROCESS_BACKEND}" backend; remove them before changing it`,
        'INVALID_SCOPE',
      );
    if (backend) {
      try {
        await backend.bindScope({
          scopeId: scope.id,
          config: scope.backendConfig ?? {},
          secret: scope.secret ?? null,
        });
      } catch (error) {
        if (!partial || error instanceof HostManagementError) throw error;
        throw new HostManagementError(
          `Could not bind scope "${scope.id}" to backend "${backend.name}"`,
          'BACKEND_UNAVAILABLE',
        );
      }
    }
    const state: ScopeState = current
      ? { ...current, scope, key }
      : { scope, key, revision: 0, lastSet: null };
    this.scopes.set(scope.id, state);
    return state;
  }

  /** The external-service backend a scope names, or null for in-process. */
  private backendOf(scope: HostScope): ServiceBackend | null {
    const name = scope.backend ?? IN_PROCESS_BACKEND;
    if (name === IN_PROCESS_BACKEND) {
      if (
        !this.options.registry
          .listBackends()
          .some((backend) => backend.kind === 'in-process')
      )
        throw new HostManagementError(
          'This Host runs no in-process Apps',
          'BACKEND_UNAVAILABLE',
        );
      return null;
    }
    const backend = this.options.registry
      .listBackends()
      .find(
        (candidate) => isServiceBackend(candidate) && candidate.name === name,
      );
    if (!backend || !isServiceBackend(backend))
      throw new HostManagementError(
        `This Host offers no "${name}" backend`,
        'BACKEND_UNAVAILABLE',
      );
    return backend;
  }

  /** A spec's backend kind has to be the one its scope names. */
  private assertBackend(spec: HostDeploymentSpec): void {
    const issue = this.backendIssue(spec, spec.scope);
    if (issue) throw new HostManagementError(issue.error, 'INVALID_SCOPE');
  }

  private backendIssue(
    spec: HostDeploymentSpec,
    scope?: HostScope,
  ): DeploymentIssue | undefined {
    const backend = scope?.backend ?? IN_PROCESS_BACKEND;
    if (
      (backend !== IN_PROCESS_BACKEND) !==
      (spec.backend === 'external-service')
    ) {
      return {
        errorCode: 'DEPLOYMENT_BACKEND_MISMATCH',
        error: `Deployment "${spec.id}" runs on "${spec.backend}", but its scope "${scope?.id}" runs on "${backend}"`,
      };
    }
  }

  private async logsDirectory(appId: string): Promise<string> {
    const base = this.options.appVolumesDir;
    const directory = path.join(base, appId, 'storage', 'logs');
    try {
      if (
        (await realpath(directory)) !==
        path.join(await realpath(base), appId, 'storage', 'logs')
      )
        throw new Error('Invalid log directory.');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    return directory;
  }
}

function validateScopeShape(scope: HostScope, partial = false): void {
  if (!scope || typeof scope !== 'object' || (partial && Array.isArray(scope)))
    throw new HostManagementError('Scope must be an object', 'INVALID_SCOPE');
  try {
    assertScopeId(scope.id);
  } catch (error) {
    if (!partial) throw error;
    throw new HostManagementError('Invalid scope ID', 'INVALID_SCOPE');
  }
  if (
    partial &&
    scope.backend !== undefined &&
    typeof scope.backend !== 'string'
  ) {
    throw new HostManagementError(
      'Scope backend must be a string',
      'INVALID_SCOPE',
    );
  }
  if (scope.id === UNSCOPED || scope.id.startsWith('__'))
    throw new HostManagementError(
      `Scope ID "${scope.id}" is reserved`,
      'INVALID_SCOPE',
    );
  if (
    scope.backendConfig !== undefined &&
    (typeof scope.backendConfig !== 'object' ||
      scope.backendConfig === null ||
      Array.isArray(scope.backendConfig))
  )
    throw new HostManagementError(
      `Scope "${scope.id}" backend settings must be an object`,
      'INVALID_SCOPE',
    );
}

/** In-process takes no settings and no credentials; an external-service backend checks its own. */
function validateScope(scope: HostScope, backend: ServiceBackend | null): void {
  if (!backend) {
    if (Object.keys(scope.backendConfig ?? {}).length)
      throw new HostManagementError(
        'In-process Apps take no backend settings.',
        'INVALID_SCOPE',
      );
    if (scope.secret && Object.keys(scope.secret).length)
      throw new HostManagementError(
        'In-process Apps take no credentials.',
        'INVALID_SCOPE',
      );
    return;
  }
  try {
    backend.validate(scope.backendConfig ?? {}, scope.secret ?? null);
  } catch (error) {
    throw new HostManagementError(errorMessage(error), 'INVALID_SCOPE');
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
