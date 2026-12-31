import { deploymentErrorCode } from '../errors.js';
import {
  beginDeploymentSwitch,
  deploymentCheckpoint,
  DeploymentCancelledError,
  withDeploymentControl,
  type DeploymentControl,
} from '../deployment-control.js';
import { createDiagnosticLogger, type Logger } from '@nocobase/logging';
import {
  deploymentLog,
  deploymentFailure,
  withDeploymentLog,
  type DeploymentLogListener,
} from '../deployment-log.js';
/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type {
  ArtifactResolver,
  ResolvedArtifact,
} from '../artifact-resolver.ts';
import type { AppRuntimeRegistry } from '../app-registry.ts';
import type { AppDefinition } from '../app-types.ts';
import { isServiceBackend, type ServiceBackend } from '../service-backend.ts';
import type { AppVolumeManager } from '../deployment/volume-manager.ts';
import { fullErrorMessage } from '../errors.ts';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  access,
  lstat,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { schemaDialects, schemaBackupRunner } from './backups.ts';
import { readHostRuntime } from './runtime.ts';
import { HostManagementError } from './scopes.ts';
import {
  deploymentSetPayload,
  filterDeployments,
  rejectedIdentities,
  validateDeploymentSet,
  validateSetEnvelope,
  type DeploymentIssue,
} from './deployment-set.ts';
import {
  assertConfigRevision,
  compareRevisions,
  CONFIG_BACKUPS_KEPT,
  currentPublishedRecord,
  hostIssues,
  leafPaths,
  pathList,
  readPublishedRecord,
  removePublishedRecord,
  sha256,
  shadowedPath,
  shadowedPaths,
  writePublishedRecord,
} from './config-publish.ts';
import type {
  AppConfigPreview,
  AppConfigReloadResult,
} from '@nocobase/app-server/config';
import type {
  AppConfigHostStatus,
  PublishAppConfigOptions,
  PublishAppConfigResult,
  ApplyDeploymentSetResult,
  HostDeploymentSet,
  HostDeploymentSpec,
  HostDeploymentStatus,
  HostRejectedDeployment,
  HostScope,
  HostRestartAppOptions,
  HostStatus,
  HostCancelResult,
  HostDeploymentProgress,
  HostConfigShadowedPath,
} from './types.ts';

/**
 * What a managed Host remembers of an App across its own restarts, in `<appRevisionsDir>/<appId>/.lifecycle.json`:
 * when it was last requested, and whether it is dormant (its expanded release removed) with the definition to
 * register it under until a request prepares it again.
 */
interface LifecycleState {
  readonly formatVersion: 1;
  readonly lastAccessedAt: number | null;
  readonly dormant: boolean;
  readonly checksum?: string;
  readonly definition?: AppDefinition;
}

const LIFECYCLE_STATE_FILE = '.lifecycle.json';

export interface ManagedReconcilerOptions {
  logger?: Logger;
  registry: AppRuntimeRegistry;
  artifactResolver: ArtifactResolver;
  volumes: AppVolumeManager;
  deploymentsDir: string;
}

export class ManagedReconciler {
  private readonly diagnostic: ReturnType<typeof createDiagnosticLogger>;
  private readonly registry: AppRuntimeRegistry;
  private readonly artifactResolver: ArtifactResolver;
  private readonly volumes: AppVolumeManager;
  private readonly deploymentsDir: string;
  private statuses = new Map<string, HostDeploymentStatus>();
  /** The latest spec per App: what a dormant App is prepared again from. */
  private readonly specs = new Map<string, HostDeploymentSpec>();
  private desiredRevision = 0;
  private reconciledRevision = 0;
  private lastSetPayload: string | null = null;
  private readonly queue: { run(): Promise<void>; cancel?(): void }[] = [];
  private busy = false;
  private readonly controls = new Map<
    string,
    {
      appId: string;
      scopeId: string | undefined;
      control: DeploymentControl;
      abortController: AbortController;
      started: boolean;
      notify(queueAhead?: number): void;
      cancel(): void;
    }
  >();

  constructor(options: ManagedReconcilerOptions) {
    this.diagnostic = createDiagnosticLogger(options.logger);
    this.registry = options.registry;
    this.artifactResolver = options.artifactResolver;
    this.volumes = options.volumes;
    this.deploymentsDir = options.deploymentsDir;
    this.registry.setDormancyHooks({
      hibernate: (definition, lastAccessedAt) =>
        this.hibernate(definition, lastAccessedAt),
      materialize: (definition) => this.materialize(definition),
    });
    this.registry.onLifecycle((event) => {
      if (event.kind !== 'idle-stopped') return;
      void this.writeLifecycleState(event.appId, {
        formatVersion: 1,
        lastAccessedAt: event.lastAccessedAt,
        dormant: false,
      }).catch((error: unknown) =>
        this.diagnostic.warn('Failed to record app lifecycle state', {
          appId: event.appId,
          error,
        }),
      );
    });
  }

  /** Records every App's last access, so a restarted Host keeps counting idle and dormancy time from it. */
  async persistLifecycleState(): Promise<void> {
    await Promise.allSettled(
      [...this.specs.keys()].map(async (appId) => {
        if (this.registry.isDormant(appId)) return;
        await this.writeLifecycleState(appId, {
          formatVersion: 1,
          lastAccessedAt: this.registry.lastAccessedAt(appId),
          dormant: false,
        });
      }),
    );
  }

  private lifecycleStatePath(appId: string): string {
    if (!/^[a-zA-Z0-9_-]+$/.test(appId)) throw new Error('Invalid app ID');
    return path.join(this.deploymentsDir, appId, LIFECYCLE_STATE_FILE);
  }

  private async readLifecycleState(
    appId: string,
  ): Promise<LifecycleState | null> {
    try {
      const value = JSON.parse(
        await readFile(this.lifecycleStatePath(appId), 'utf8'),
      ) as Partial<LifecycleState>;
      return value.formatVersion === 1 ? (value as LifecycleState) : null;
    } catch {
      return null;
    }
  }

  private async writeLifecycleState(
    appId: string,
    state: LifecycleState,
  ): Promise<void> {
    const target = this.lifecycleStatePath(appId);
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      // An App on an external-service backend has no expanded release, so its directory may not exist yet.
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(temporary, `${JSON.stringify(state)}\n`, {
        mode: 0o600,
      });
      await rename(temporary, target);
    } finally {
      await rm(temporary, { force: true });
    }
  }

  /** Removes a stopped App's expanded release; its definition, configuration and data stay. */
  private async hibernate(
    definition: AppDefinition,
    lastAccessedAt: number,
  ): Promise<void> {
    const spec = this.specs.get(definition.id);
    if (!spec)
      throw new Error(
        `App "${definition.id}" has no deployment to prepare it from later`,
      );
    await this.writeLifecycleState(definition.id, {
      formatVersion: 1,
      lastAccessedAt,
      dormant: true,
      checksum: spec.artifact.checksum.toLowerCase(),
      definition,
    });
    const root = path.join(this.deploymentsDir, definition.id);
    const entries = await readdir(root, { withFileTypes: true }).catch(
      () => [],
    );
    for (const entry of entries) {
      if (!entry.isDirectory() || !/^[a-f0-9]{64}$/.test(entry.name)) continue;
      // Renamed first, so that an interrupted removal never leaves a revision that looks installed.
      const trash = path.join(root, `.${randomUUID()}.dormant`);
      await rename(path.join(root, entry.name), trash);
      await rm(trash, { recursive: true, force: true });
    }
  }

  /** Expands a dormant App's release again, at the same content-addressed path its definition names. */
  private async materialize(
    definition: AppDefinition,
    spec = this.specs.get(definition.id),
    content?: string,
  ): Promise<void> {
    if (!spec)
      throw new Error(`App "${definition.id}" has no deployment to prepare`);
    const artifact = await this.artifactResolver.resolve(spec.artifact);
    if (
      artifact.definition.server?.rootDir !== definition.server?.rootDir ||
      artifact.definition.server?.entrypoint !== definition.server?.entrypoint
    ) {
      await artifact.rollback();
      throw new Error(
        `App "${definition.id}" was prepared from a release that does not match its definition`,
      );
    }
    try {
      await this.checkActivation(definition, content);
    } catch (error) {
      await artifact.rollback();
      throw error;
    }
    await artifact.commit();
    await this.writeLifecycleState(definition.id, {
      formatVersion: 1,
      lastAccessedAt: this.registry.lastAccessedAt(definition.id),
      dormant: false,
    });
  }

  /** The definition a deployment registers, with its idle and dormancy policy. */
  private lifecyclePolicy(
    definition: AppDefinition,
    spec: HostDeploymentSpec,
  ): AppDefinition['resourcePolicy'] {
    if (spec.idleStopMs === undefined && spec.dormantAfterMs === undefined)
      return definition.resourcePolicy;
    return {
      ...definition.resourcePolicy,
      ...(spec.idleStopMs !== undefined ? { idleTtlMs: spec.idleStopMs } : {}),
      ...(spec.dormantAfterMs !== undefined
        ? { dormantAfterMs: spec.dormantAfterMs }
        : {}),
    };
  }

  applyDeploymentSet(
    deploymentSet: HostDeploymentSet,
  ): Promise<ApplyDeploymentSetResult> {
    return this.enqueue(() => this.applyDeploymentSetUnlocked(deploymentSet));
  }

  restoreDeploymentSet(
    deploymentSet: HostDeploymentSet,
    check?: (spec: HostDeploymentSpec) => DeploymentIssue | undefined,
  ): Promise<ApplyDeploymentSetResult> {
    return this.enqueue(() =>
      this.applyDeploymentSetUnlocked(deploymentSet, true, check),
    );
  }

  deploymentProgress(
    operationId: string,
    appId: string,
    scopeId?: string,
  ): HostDeploymentProgress | null {
    const item = this.controls.get(`${scopeId ?? ''}\u0000${operationId}`);
    if (!item || item.appId !== appId || item.scopeId !== scopeId) return null;
    const queued = [...this.controls.values()].filter(
      (value) => !value.started,
    );
    return {
      state: item.control.cancelled
        ? 'cancelling'
        : item.started
          ? 'running'
          : 'queued',
      queueAhead: item.started
        ? null
        : queued.indexOf(item) + (this.busy ? 1 : 0),
      cancellable: !item.control.switching,
    };
  }

  cancelDeployment(
    operationId: string,
    appId: string,
    scopeId?: string,
    queuedOnly = false,
  ): HostCancelResult {
    const item = this.controls.get(`${scopeId ?? ''}\u0000${operationId}`);
    if (!item || item.appId !== appId || item.scopeId !== scopeId)
      return 'notFound';
    if (item.control.switching || (queuedOnly && item.started))
      return 'tooLate';
    if (item.control.cancelled)
      return item.started ? 'cancelling' : 'cancelled';
    item.control.cancelled = true;
    item.abortController.abort(new DeploymentCancelledError());
    if (!item.started) {
      item.cancel();
      this.controls.delete(`${scopeId ?? ''}\u0000${operationId}`);
      this.notifyQueue();
      return 'cancelled';
    }
    item.notify();
    return 'cancelling';
  }

  private notifyQueue(): void {
    let ahead = this.busy ? 1 : 0;
    for (const item of this.controls.values())
      if (!item.started) item.notify(ahead++);
  }

  applyDeployment(
    deployment: HostDeploymentSpec,
    listener?: DeploymentLogListener,
  ): Promise<HostStatus> {
    validateDeploymentSet({ revision: 1, deployments: [deployment] });
    const operationId = deployment.operationId ?? deployment.id;
    const abortController = new AbortController();
    const control: DeploymentControl = {
      cancelled: false,
      switching: false,
      signal: abortController.signal,
    };
    let sequence = 0;
    const queuedAt = Date.now();
    const emit = (phase: string, msg: string, details = {}): void =>
      listener?.({
        time: new Date().toISOString(),
        level: 'info',
        sequence: ++sequence,
        appId: deployment.appId,
        deploymentId: operationId,
        phase,
        msg,
        ...details,
      });
    const item = {
      appId: deployment.appId,
      scopeId: deployment.scope?.id,
      control,
      abortController,
      started: false,
      notify: (ahead?: number): void => {
        if (item.started)
          emit(
            'cancelling',
            'Cancellation requested; waiting for the current step to finish',
          );
        else {
          const queueAhead =
            ahead ??
            this.deploymentProgress(
              operationId,
              deployment.appId,
              deployment.scope?.id,
            )?.queueAhead ??
            0;
          emit('queued', `Deployment queued; ${queueAhead} ahead`, {
            queueAhead,
          });
        }
      },
      cancel: (): void => {},
    };
    const key = `${deployment.scope?.id ?? ''}\u0000${operationId}`;
    this.controls.set(key, item);
    const promise = this.enqueue(
      async () => {
        item.started = true;
        this.notifyQueue();
        const previousStatus = this.statuses.get(deployment.id);
        try {
          this.assertDeploymentIdentity(deployment);
          const revision = this.nextRevision();
          emit('resolving', 'Deployment started', {
            waitDurationMs: Date.now() - queuedAt,
          });
          await withDeploymentControl(control, () =>
            withDeploymentLog(
              (entry) => listener?.({ ...entry, sequence: ++sequence }),
              deployment.appId,
              operationId,
              () => this.reconcileDeployment(revision, deployment, false, true),
            ),
          );
          this.reconciledRevision = revision;
          return this.getStatus();
        } catch (error) {
          if (error instanceof DeploymentCancelledError) {
            if (previousStatus)
              this.statuses.set(deployment.id, previousStatus);
            else this.statuses.delete(deployment.id);
            emit(
              'cancelled',
              'Deployment cancelled after cleaning temporary files',
            );
          }
          throw error;
        } finally {
          this.controls.delete(key);
        }
      },
      (reject) => {
        item.cancel = () => {
          emit('cancelled', 'Queued deployment cancelled');
          reject(new DeploymentCancelledError());
        };
      },
    );
    item.notify();
    return promise;
  }

  startDeployment(deployment: HostDeploymentSpec): Promise<HostStatus> {
    return this.enqueue(async () => {
      const running = {
        ...deployment,
        desiredState: 'running' as const,
        activation: 'eager' as const,
      };
      validateDeploymentSet({ revision: 1, deployments: [running] });
      this.assertDeploymentIdentity(running);
      const revision = this.nextRevision();
      if (this.registry.has(deployment.appId)) {
        this.markPending(revision, running);
        const previousDefinition = this.registry.definition(deployment.appId);
        const previousConfigPath = previousDefinition?.configPath;
        let candidateConfigPath: string | undefined;
        let definitionUpdated = false;
        let app;
        try {
          const env =
            running.backend === 'in-process'
              ? running.env
              : managedServiceEnv(running);
          const prepared = await this.prepareConfig(
            running,
            previousConfigPath,
            previousDefinition && { ...previousDefinition, env },
          );
          const configPath = prepared.path;
          // Only a file this start wrote is removed on failure; a published file it kept stays.
          if (prepared.written) candidateConfigPath = configPath;
          const envChanged = !sameEnv(previousDefinition?.env, env);
          if (
            previousDefinition &&
            (previousConfigPath !== configPath || envChanged)
          ) {
            await this.registry.updateDefinition(deployment.appId, {
              ...previousDefinition,
              configPath,
              env: env ? { ...env } : undefined,
            });
            definitionUpdated = true;
          }
          app = await this.registry.ensureActive(deployment.appId);
          await this.settlePublished(deployment.appId, configPath);
          this.specs.set(deployment.appId, running);
          if (previousConfigPath && previousConfigPath !== configPath) {
            await this.volumes
              .removeConfig(deployment.appId, previousConfigPath)
              .catch((error: unknown) => {
                this.diagnostic.warn(
                  'Failed to clean up previous app configuration after start',
                  {
                    appId: deployment.appId,
                    error,
                  },
                );
              });
          }
        } catch (error) {
          if (definitionUpdated && previousDefinition) {
            await this.registry
              .updateDefinition(deployment.appId, previousDefinition)
              .catch((restoreError: unknown) => {
                this.diagnostic.warn(
                  'Failed to restore previous app definition after start failure',
                  {
                    appId: deployment.appId,
                    error: restoreError,
                  },
                );
              });
          }
          if (
            candidateConfigPath &&
            candidateConfigPath !== previousConfigPath
          ) {
            await this.volumes
              .removeConfig(deployment.appId, candidateConfigPath)
              .catch((cleanupError: unknown) => {
                this.diagnostic.warn(
                  'Failed to clean up candidate app configuration after start failure',
                  {
                    appId: deployment.appId,
                    error: cleanupError,
                  },
                );
              });
          }
          const status = this.requireStatus(deployment.appId);
          this.statuses.set(status.id, {
            ...status,
            observedState: 'failed',
            error: fullErrorMessage(error),
            errorCode: deploymentErrorCode(error),
          });
          throw error;
        }
        this.statuses.set(deployment.id, {
          id: deployment.id,
          appId: deployment.appId,
          desiredState: 'running',
          observedState: 'running',
          revision,
          cacheHit: this.statuses.get(deployment.id)?.cacheHit ?? null,
          app,
          error: null,
        });
      } else {
        await this.reconcileDeployment(revision, running);
      }
      this.reconciledRevision = revision;
      return this.getStatus();
    });
  }

  /**
   * The configuration file a deployment runs with: its inline content written (`written`), a published file kept in
   * its place, or the file it names. Only a written file is the caller's to remove when the deployment fails.
   */
  private async prepareConfig(
    spec: HostDeploymentSpec,
    previousConfigPath?: string,
    activating?: AppDefinition,
  ): Promise<{ readonly path: string | undefined; readonly written: boolean }> {
    const revision = spec.config?.revision ?? spec.id;
    const configPath =
      spec.config?.content !== undefined
        ? this.volumes.managedConfigPath(spec.appId, revision)
        : spec.config
          ? (spec.config.path ??
            previousConfigPath ??
            this.volumes.configPath(spec.appId))
          : undefined;
    const content =
      spec.config?.content !== undefined &&
      (await this.shouldWriteConfig(spec.appId, revision, configPath!))
        ? spec.config.content
        : undefined;
    if (activating) {
      const candidate = { ...activating, configPath };
      let checked = false;
      // Only the in-process CLI needs its release expanded first. A request may
      // have prepared it already by the time we acquire the registry lock.
      if (
        candidate.backend === 'in-process' &&
        this.registry.isDormant(spec.appId)
      ) {
        await this.registry.prepare(spec.appId, async () => {
          await this.materialize(candidate, spec, content);
          checked = true;
        });
      }
      if (!checked) await this.checkActivation(candidate, content);
    }
    if (content !== undefined)
      await this.volumes.writeConfig(spec.appId, revision, content);
    return { path: configPath, written: content !== undefined };
  }

  /** Check before replacing even a configuration file with the same revision as the running App's. */
  private async checkActivation(
    definition: AppDefinition,
    content?: string,
  ): Promise<void> {
    const dialects = await schemaDialects(definition, content);
    if (!dialects.size) return;
    const isolated =
      content !== undefined
        ? await this.volumes.writeIsolatedConfig(definition.id, content)
        : undefined;
    try {
      await schemaBackupRunner(
        { registry: this.registry, volumesDir: this.volumes.volumesDir },
        isolated ? { ...definition, configPath: isolated } : definition,
        dialects,
      );
    } finally {
      if (isolated) await this.volumes.releaseIsolatedConfig(isolated);
    }
  }

  stopDeployment(appId: string): Promise<HostStatus> {
    return this.enqueue(async () => {
      const status = this.requireStatus(appId);
      const revision = this.nextRevision();
      await this.registry.unregister(appId, {
        reason: `deployment ${status.id} stopped`,
      });
      // A stopped App reads its file when it starts again: what a failed publish left needing attention is over.
      const {
        needsAttention: _needsAttention,
        errorCode: _errorCode,
        ...rest
      } = status;
      this.statuses.set(status.id, {
        ...rest,
        desiredState: 'stopped',
        observedState: 'stopped',
        revision,
        cacheHit: status.cacheHit,
        app: null,
        error: null,
      });
      this.reconciledRevision = revision;
      return this.getStatus();
    });
  }

  /**
   * Removes the App: its runtime, definition and unpacked releases, and with `purgeData` (the default) its data
   * volume too. An App on an external-service backend also loses what that backend ran it on.
   */
  removeDeployment(
    appId: string,
    options: {
      readonly purgeData?: boolean;
      readonly keepBackups?: boolean;
      readonly scopeId?: string;
      readonly backend?: ServiceBackend | null;
    } = {},
  ): Promise<HostStatus> {
    return this.enqueue(async () => {
      if (!/^[a-zA-Z0-9_-]+$/.test(appId)) throw new Error('Invalid app ID');
      const purgeData = options.purgeData !== false;
      const keepBackups = options.keepBackups === true;
      const revision = this.nextRevision();
      const status = [...this.statuses.values()].find(
        (candidate) => candidate.appId === appId,
      );
      const definition = this.definitionForDisposal(appId);
      const backend = keepBackups
        ? (options.backend ??
          (definition && this.serviceBackend(definition.backend)))
        : null;
      const scopeId = options.scopeId ?? this.specs.get(appId)?.scope?.id;
      if (backend && (!backend.disposeKeepingBackups || !scopeId))
        throw new HostManagementError(
          'This backend cannot keep backups when purging an App',
          'BACKUP_RETENTION_UNSUPPORTED',
        );
      await this.registry.unregister(appId, {
        reason: status
          ? `deployment ${status.id} removed`
          : `app ${appId} removed`,
      });
      if (keepBackups) {
        // A recoverable failure must keep the spec that identifies the backend's resources.
        if (scopeId) await backend?.disposeKeepingBackups?.(appId, scopeId);
      } else if (definition) await this.disposeService(definition, purgeData);
      const remove = { recursive: true, force: true };
      const volume = path.join(this.volumes.volumesDir, appId);
      if (purgeData && keepBackups) {
        const info = await lstat(volume).catch(
          (error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT') return undefined;
            throw error;
          },
        );
        if (info && !info.isDirectory())
          throw new Error('Invalid App volume directory');
        const entries = await readdir(volume).catch(
          (error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT') return [];
            throw error;
          },
        );
        for (const entry of entries) {
          if (entry !== 'backups') await rm(path.join(volume, entry), remove);
        }
      } else if (purgeData) await rm(volume, remove);
      await rm(path.join(this.deploymentsDir, appId), remove);
      if (status) this.statuses.delete(status.id);
      this.specs.delete(appId);
      this.reconciledRevision = revision;
      return this.getStatus();
    });
  }

  /**
   * Converges one scope: removes `remove` (their data stays) and reconciles `deployments`, leaving every other App of
   * the Host alone. The scope's revision is its caller's business; the Host-wide revision moves on.
   */
  reconcileScope(options: {
    readonly deployments: readonly HostDeploymentSpec[];
    readonly remove: readonly string[];
    readonly restoring: boolean;
  }): Promise<HostStatus> {
    return this.enqueue(async () => {
      validateDeploymentSet({
        revision: 1,
        deployments: [...options.deployments],
      });
      for (const spec of options.deployments)
        this.assertDeploymentIdentity(spec);
      await this.reconcileScopeUnlocked(options);
      return this.getStatus();
    });
  }

  /** Keeps partial preflight, reconciliation and ownership updates in the same queue turn. */
  restorePartialScope(
    scope: HostScope,
    restore: (
      reconcile: (
        specs: HostDeploymentSpec[],
        remove: string[],
        check: (spec: HostDeploymentSpec) => DeploymentIssue | undefined,
      ) => Promise<{
        deployments: HostDeploymentSpec[];
        rejected: HostRejectedDeployment[];
        removed: string[];
      }>,
    ) => Promise<ApplyDeploymentSetResult>,
  ): Promise<ApplyDeploymentSetResult> {
    return this.enqueue(() =>
      restore(async (specs, remove, check) => {
        const { deployments, rejected } = this.preflightRestore(specs, check);
        const protectedIds = rejectedIdentities(rejected);
        const wanted = new Set(deployments.map((spec) => spec.appId));
        for (const { id, appId } of this.statuses.values()) {
          if (protectedIds.deploymentIds.has(id))
            protectedIds.appIds.add(appId);
        }
        const removed = remove.filter(
          (appId) => !wanted.has(appId) && !protectedIds.appIds.has(appId),
        );
        await this.reconcileScopeUnlocked({
          deployments: deployments.map((spec) => ({ ...spec, scope })),
          remove: removed,
          restoring: true,
        });
        return { deployments, rejected, removed };
      }),
    );
  }

  private async reconcileScopeUnlocked(options: {
    readonly deployments: readonly HostDeploymentSpec[];
    readonly remove: readonly string[];
    readonly restoring: boolean;
  }): Promise<void> {
    const revision = this.nextRevision();
    for (const appId of options.remove) {
      const status = [...this.statuses.values()].find(
        (candidate) => candidate.appId === appId,
      );
      const definition = this.definitionForDisposal(appId);
      await this.registry.unregister(appId, {
        reason: `app ${appId} removed from its scope`,
      });
      if (definition) await this.disposeService(definition, false);
      if (status) this.statuses.delete(status.id);
      this.specs.delete(appId);
    }
    for (const spec of options.deployments) {
      if (!this.statuses.has(spec.id) && spec.desiredState === 'running')
        this.markPending(revision, spec);
      await this.reconcileDeployment(revision, spec, options.restoring);
    }
    this.reconciledRevision = revision;
  }

  /**
   * The configuration a deployment carries, without writing anything: its inline content, or what the file it names
   * holds now. Undefined when it has none or the file cannot be read.
   */
  deploymentConfigContent(
    spec: HostDeploymentSpec,
  ): Promise<string | undefined> {
    return this.enqueue(async () => {
      validateDeploymentSet({ revision: 1, deployments: [spec] });
      if (spec.config?.content !== undefined) return spec.config.content;
      const configPath = (await this.prepareConfig(spec)).path;
      return configPath
        ? await readFile(configPath, 'utf8').catch(() => undefined)
        : undefined;
    });
  }

  /**
   * The definition a restore runs its command with, without registering or starting anything: an in-process App's
   * release expanded here (reused when it is), the deployment's configuration written where the App reads it and its
   * data directory; an external service's definition as its backend runs it. Queued behind deployments, so a release
   * is never pruned or replaced while it is prepared.
   *
   * A restore runs with the deployment's configuration and the App is deployed with it afterwards, so a configuration
   * published since that deployment is forgotten first: otherwise the same deployment revision would keep it. Answers
   * the SHA-256 of the file the command reads.
   */
  restoreDefinition(spec: HostDeploymentSpec): Promise<{
    readonly definition: AppDefinition;
    readonly configSha256?: string;
  }> {
    return this.enqueue(async () => {
      validateDeploymentSet({ revision: 1, deployments: [spec] });
      if (spec.config?.content !== undefined) {
        const record = await readPublishedRecord(
          this.deploymentsDir,
          spec.appId,
        );
        if (record) {
          await removePublishedRecord(this.deploymentsDir, spec.appId);
          await this.volumes
            .removeConfigBackups(spec.appId, record.configPath)
            .catch(() => undefined);
        }
      }
      const configPath = (await this.prepareConfig(spec)).path;
      const configSha256 = configPath
        ? await readFile(configPath).then(sha256, () => undefined)
        : undefined;
      return {
        definition: await this.definitionFor(spec, configPath),
        ...(configSha256 !== undefined ? { configSha256 } : {}),
      };
    });
  }

  /**
   * The definition a backup runs with, and the revision of its configuration: the file the App runs with now (as
   * deployed or published since), copied to a file of its own in the same queued step that reads its revision. A
   * publish while the backup runs then changes neither, so the backup's record names the configuration it was taken
   * with (its revision and SHA-256). `dispose` removes the copy and nothing else.
   */
  backupDefinition(spec: HostDeploymentSpec): Promise<{
    readonly definition: AppDefinition;
    readonly configRevision?: string;
    readonly configSha256?: string;
    readonly dispose: () => Promise<void>;
  }> {
    return this.enqueue(async () => {
      validateDeploymentSet({ revision: 1, deployments: [spec] });
      const configPath =
        (await this.currentConfig(spec)) ??
        (await this.prepareConfig(spec)).path;
      const deployed = spec.config
        ? (spec.config.revision ?? spec.id)
        : undefined;
      // A file the deployment names (`config.path`) is copied the same way; only a missing one is used as it is.
      const content = configPath
        ? await readFile(configPath).catch(() => null)
        : null;
      if (!configPath || !content)
        return {
          definition: await this.definitionFor(spec, configPath),
          ...(deployed !== undefined ? { configRevision: deployed } : {}),
          dispose: () => Promise.resolve(),
        };
      const record = await readPublishedRecord(this.deploymentsDir, spec.appId);
      const configRevision =
        record &&
        record.configPath === configPath &&
        record.sha256 === sha256(content)
          ? (record.revision ?? record.baseSpecRevision)
          : (this.volumes.managedConfigRevision(spec.appId, configPath) ??
            deployed);
      const snapshot = await this.volumes.writeIsolatedConfig(
        spec.appId,
        content.toString('utf8'),
      );
      const dispose = (): Promise<void> =>
        this.volumes.releaseIsolatedConfig(snapshot);
      try {
        return {
          definition: await this.definitionFor(spec, snapshot),
          ...(configRevision !== undefined ? { configRevision } : {}),
          configSha256: sha256(content),
          dispose,
        };
      } catch (error) {
        await dispose();
        throw error;
      }
    });
  }

  /**
   * The definition to check a restore with before the App stops: the spec's inline configuration is written to a
   * file of its own rather than where the running App reads it, so a refused restore never changes that. `dispose`
   * removes that file and nothing else; it is already removed when preparing the definition fails.
   */
  preflightDefinition(spec: HostDeploymentSpec): Promise<{
    readonly definition: AppDefinition;
    readonly dispose: () => Promise<void>;
  }> {
    return this.enqueue(async () => {
      validateDeploymentSet({ revision: 1, deployments: [spec] });
      const isolated =
        spec.config?.content !== undefined
          ? await this.volumes.writeIsolatedConfig(
              spec.appId,
              spec.config.content,
            )
          : undefined;
      const dispose = async (): Promise<void> => {
        if (isolated) await this.volumes.releaseIsolatedConfig(isolated);
      };
      try {
        const definition = await this.definitionFor(
          spec,
          isolated ?? (await this.prepareConfig(spec)).path,
        );
        return { definition, dispose };
      } catch (error) {
        await dispose();
        throw error;
      }
    });
  }

  private async definitionFor(
    spec: HostDeploymentSpec,
    configPath: string | undefined,
  ): Promise<AppDefinition> {
    if (spec.backend !== 'in-process')
      return this.serviceDefinition(spec, configPath);
    const artifact = await this.artifactResolver
      .restore(spec.artifact)
      .catch(() => this.artifactResolver.resolve(spec.artifact));
    return {
      ...artifact.definition,
      id: spec.appId,
      appName: spec.appId,
      backend: spec.backend,
      isolation: spec.backend,
      dataDir: await this.volumes.prepareStorageDir(spec.appId),
      configPath,
      managedConfig: true,
      env: spec.env ? { ...spec.env } : undefined,
    };
  }

  /** The configuration file an App runs with now, when the Host keeps one: published content survives here. */
  private async currentConfig(
    spec: HostDeploymentSpec,
  ): Promise<string | undefined> {
    const registered = this.registry.definition(spec.appId)?.configPath;
    if (registered) return registered;
    if (spec.config?.content === undefined) return undefined;
    const written = this.volumes.managedConfigPath(
      spec.appId,
      spec.config.revision ?? spec.id,
    );
    return (await access(written).then(
      () => true,
      () => false,
    ))
      ? written
      : undefined;
  }

  /** Stops an App before its data is restored; an App this Host does not run is left alone. */
  stopForRestore(appId: string): Promise<void> {
    if (![...this.statuses.values()].some((status) => status.appId === appId))
      return Promise.resolve();
    return this.stopDeployment(appId).then(() => undefined);
  }

  /** The spec an App was last deployed or restored with. */
  specOf(appId: string): HostDeploymentSpec | undefined {
    return this.specs.get(appId);
  }

  /**
   * Publishes an App's configuration file while it runs: the content is checked by the App first (`preview`), then
   * replaces the file in place with the previous one kept as a backup, and the App reloads it. A refusal changes
   * neither the file nor the running App; a reload that fails puts the previous file back. Queued with the App's
   * deployments, starts, stops and restarts.
   */
  publishAppConfig(
    appId: string,
    content: string,
    options: PublishAppConfigOptions = {},
  ): Promise<PublishAppConfigResult> {
    return this.enqueue(() =>
      this.publishAppConfigUnlocked(appId, content, options),
    );
  }

  private async publishAppConfigUnlocked(
    appId: string,
    content: string,
    options: PublishAppConfigOptions,
  ): Promise<PublishAppConfigResult> {
    if (typeof content !== 'string')
      throw new Error('Configuration content must be a string');
    const mode = options.mode ?? 'any';
    if (mode !== 'any' && mode !== 'live-only')
      throw new Error('Invalid configuration publish mode');
    if (options.revision !== undefined) assertConfigRevision(options.revision);
    const refuse = (
      reason: Extract<PublishAppConfigResult, { ok: false }>['reason'],
      details: Omit<
        Extract<PublishAppConfigResult, { ok: false }>,
        'ok' | 'reason'
      > = {},
    ): PublishAppConfigResult => {
      this.diagnostic.info('config.publish', {
        appId,
        revision: options.revision,
        mode,
        outcome: reason,
      });
      return { ok: false, reason, ...details };
    };
    const definition = this.registry.definition(appId);
    if (!definition || !this.registry.isActive(appId))
      return refuse('APP_NOT_RUNNING');
    const configPath = definition.configPath;
    const base =
      configPath && this.volumes.managedConfigRevision(appId, configPath);
    if (!configPath || !base) return refuse('CONFIG_NOT_HOST_MANAGED');
    const liveReload = this.liveReload(definition);
    if (!liveReload && mode === 'live-only')
      return refuse('CONFIG_REQUIRES_RESTART', {
        issues: [
          {
            path: '',
            message: 'The App backend cannot reload configuration in place',
            level: 'warning',
          },
        ],
      });

    const current = await readFile(configPath, 'utf8');
    const published = await currentPublishedRecord(
      this.deploymentsDir,
      appId,
      configPath,
    );
    const currentRevision = published?.revision ?? base;
    if (options.revision !== undefined) {
      const order = compareRevisions(options.revision, currentRevision);
      if (order < 0 || (order === 0 && content !== current))
        return refuse('REVISION_NOT_NEWER');
    }
    // A publish that names no revision (an older control plane) keeps the one the App had, so ordering still holds.
    const revision = options.revision ?? currentRevision;
    if (content === current) {
      // A newer revision of the same content moves the record forward without touching the App.
      if (compareRevisions(revision, currentRevision) > 0)
        await this.recordPublished(appId, configPath, base, revision, content);
      this.diagnostic.info('config.publish', {
        appId,
        revision,
        mode,
        outcome: 'unchanged',
      });
      return unchangedPublish(revision);
    }

    // What the App's check said: `classified` when it told which changes apply at once and which wait for a restart.
    let checked:
      | {
          readonly classified?: {
            readonly applied: string[];
            readonly pendingRestart: string[];
            readonly pendingRestartAll: string[];
          };
          readonly shadowed: HostConfigShadowedPath[];
        }
      | undefined;
    if (liveReload) {
      const answer = await this.previewConfig(appId, content);
      if (answer === null) return refuse('APP_NOT_RUNNING');
      if ('invalid' in answer)
        return refuse('CONFIG_INVALID', { issues: answer.invalid });
      const { preview } = answer;
      if (preview) {
        const issues = hostIssues(preview.issues, 'error');
        if (issues.some((issue) => issue.level === 'error'))
          return refuse('CONFIG_INVALID', { issues });
        const applied = pathList(preview.applied);
        const pendingRestart = pathList(preview.pendingRestart);
        const pendingRestartAll = pathList(preview.pendingRestartAll);
        checked = {
          ...(applied && pendingRestart && pendingRestartAll
            ? { classified: { applied, pendingRestart, pendingRestartAll } }
            : {}),
          shadowed: shadowedPaths(preview.shadowed),
        };
      }
      // An App that cannot check configuration (a release from before `preview`) would only find an invalid file
      // once it reads it in place: refused before anything is written, so the caller deploys instead.
      if (!checked)
        return refuse('CONFIG_REQUIRES_RESTART', {
          issues: [
            {
              path: '',
              message:
                'The App cannot check configuration before it is published',
              level: 'warning',
            },
          ],
        });
      if (mode === 'live-only') {
        // An App whose check does not classify changes cannot tell a live change from one that needs a restart.
        if (!checked.classified)
          return refuse('CONFIG_REQUIRES_RESTART', {
            issues: [
              {
                path: '',
                message:
                  'The App cannot tell which changes apply without a restart',
                level: 'warning',
              },
            ],
          });
        const pending = [
          ...checked.classified.pendingRestart,
          ...checked.classified.pendingRestartAll,
        ];
        if (pending.length > 0)
          return refuse('CONFIG_REQUIRES_RESTART', { paths: pending });
      }
    }

    const backup = await this.volumes.replaceConfig(
      appId,
      configPath,
      content,
      currentRevision,
    );
    let reloaded: AppConfigReloadResult;
    try {
      reloaded = await this.reloadPublished(appId);
    } catch (error) {
      await this.rollbackPublish(appId, configPath, backup);
      return refuse('CONFIG_PUBLISH_FAILED', { issues: reloadIssues(error) });
    }
    try {
      await this.recordPublished(appId, configPath, base, revision, content);
    } catch (error) {
      // Without its record a restarted Host would not know the file was published: the App goes back to what it had.
      this.diagnostic.error(
        'Failed to record the published app configuration',
        {
          appId,
          error,
        },
      );
      await this.rollbackPublish(appId, configPath, backup);
      return refuse('CONFIG_PUBLISH_FAILED', {
        issues: [
          {
            path: '',
            message: 'The Host could not record the published configuration',
            level: 'error',
          },
        ],
      });
    }
    await this.volumes
      .pruneConfigBackups(appId, configPath, CONFIG_BACKUPS_KEPT)
      .catch((error: unknown) =>
        this.diagnostic.warn('Failed to prune app configuration backups', {
          appId,
          error,
        }),
      );
    const changedNamespaces = pathList(reloaded.changedNamespaces) ?? [];
    const result: PublishAppConfigResult = {
      ok: true,
      revision,
      applied: liveReload
        ? [...(checked?.classified?.applied ?? changedNamespaces)]
        : ['*'],
      pendingRestart: [...(checked?.classified?.pendingRestart ?? [])],
      pendingRestartAll: [...(checked?.classified?.pendingRestartAll ?? [])],
      shadowed: [...(checked?.shadowed ?? [])],
      ...(liveReload ? {} : { restarted: true }),
      changedNamespaces,
    };
    this.diagnostic.info('config.publish', {
      appId,
      revision,
      mode,
      outcome: 'published',
      applied: result.applied.length,
      pendingRestart:
        result.pendingRestart.length + result.pendingRestartAll.length,
    });
    return result;
  }

  /** Reloads a published file: throws when the App stopped, refused it, or answered with errors. */
  private async reloadPublished(appId: string): Promise<AppConfigReloadResult> {
    const reloaded = await this.registry.reloadAppConfig(appId);
    if (!reloaded)
      throw new Error(
        `App "${appId}" stopped while its configuration was published`,
      );
    // Any error the App reports fails the reload, whatever level it gives; levels only shape what is answered.
    const { errors } = reloaded as { errors?: unknown };
    if (Array.isArray(errors) && errors.length > 0)
      throw Object.assign(new Error('The App reported configuration errors'), {
        issues: errors,
      });
    return reloaded;
  }

  /**
   * Puts the file a publish replaced back and has the App reload it. When either fails the App is marked as needing
   * attention: its file or its running configuration may not be the one it had. An App that stopped meanwhile reads
   * the restored file when it starts, so it needs nothing more.
   */
  private async rollbackPublish(
    appId: string,
    configPath: string,
    backup: string,
  ): Promise<void> {
    try {
      await this.volumes.restoreConfigBackup(appId, configPath, backup);
    } catch (error) {
      // Only the kind of error: a parser's or validator's message can quote the configuration.
      this.diagnostic.error(
        'The previous app configuration could not be put back after a failed publish',
        { appId, error: errorKind(error) },
      );
      this.markNeedsAttention(
        appId,
        'The previous configuration could not be put back after a failed publish',
      );
      return;
    }
    try {
      await this.reloadPublished(appId);
    } catch (error) {
      if (!this.registry.isActive(appId)) return;
      this.diagnostic.error(
        'The previous app configuration was put back but could not be reloaded',
        { appId, error: errorKind(error) },
      );
      this.markNeedsAttention(
        appId,
        'The previous configuration was put back after a failed publish but could not be reloaded',
      );
    }
  }

  /**
   * Has the running App check configuration written to a file of its own: `preview` when it could, `invalid` when the
   * file cannot be read, an empty answer when the App cannot check, null when it stopped.
   */
  private async previewConfig(
    appId: string,
    content: string,
  ): Promise<
    // An App from before the classification answers only `desired` and `issues`.
    | { preview?: Partial<AppConfigPreview> }
    | { invalid: ReturnType<typeof hostIssues> }
    | null
  > {
    const isolated = await this.volumes.writeIsolatedConfig(appId, content);
    try {
      return await this.registry.withAppConfig(appId, async (config) => {
        if (!config?.preview) return {};
        try {
          return { preview: await config.preview(isolated) };
        } catch (error) {
          // A parser's message can quote the file, so only the kind of error is kept.
          this.diagnostic.warn('Published configuration could not be read', {
            appId,
            error: errorKind(error),
          });
          return {
            invalid: [
              {
                path: '',
                message: 'The configuration file could not be read',
                level: 'error' as const,
              },
            ],
          };
        }
      });
    } finally {
      await this.volumes.releaseIsolatedConfig(isolated);
    }
  }

  private async recordPublished(
    appId: string,
    configPath: string,
    base: string,
    revision: string,
    content: string,
  ): Promise<void> {
    await writePublishedRecord(this.deploymentsDir, appId, {
      formatVersion: 1,
      revision,
      sha256: sha256(content),
      configPath,
      publishedAt: new Date().toISOString(),
      baseSpecRevision: base,
    });
    const spec = this.specs.get(appId);
    // The spec keeps its revision: it names the file the App reads, which a publish replaces in place.
    if (spec?.config?.content !== undefined)
      this.specs.set(appId, { ...spec, config: { ...spec.config, content } });
  }

  private markNeedsAttention(appId: string, error: string): void {
    const status = [...this.statuses.values()].find(
      (candidate) => candidate.appId === appId,
    );
    if (status)
      this.statuses.set(status.id, {
        ...status,
        needsAttention: true,
        error,
        errorCode: 'CONFIG_ROLLBACK_FAILED',
      });
  }

  private clearNeedsAttention(appId: string): void {
    for (const [id, status] of this.statuses) {
      if (status.appId !== appId || !status.needsAttention) continue;
      const { needsAttention: _cleared, ...rest } = status;
      this.statuses.set(id, { ...rest, error: null, errorCode: undefined });
    }
  }

  /** Whether configuration published to an App takes effect without restarting it. */
  private liveReload(definition: AppDefinition): boolean {
    if (definition.backend === 'in-process') return true;
    const backend = this.registry
      .listBackends()
      .find((candidate) => candidate.kind === definition.backend);
    return Boolean(
      backend &&
      isServiceBackend(backend) &&
      backend.capabilities.liveConfigReload,
    );
  }

  /**
   * Where a running App's configuration stands, without values: the last publish, what waits for a restart, and the
   * deployment paths the store or the environment overrides. Null when the App does not run.
   */
  async getAppConfigStatus(appId: string): Promise<AppConfigHostStatus | null> {
    const definition = this.registry.definition(appId);
    if (!definition || !this.registry.isActive(appId)) return null;
    const configPath = definition.configPath;
    const record = configPath
      ? await currentPublishedRecord(this.deploymentsDir, appId, configPath)
      : null;
    const liveReload = this.liveReload(definition);
    const status: AppConfigHostStatus = {
      appId,
      backend: definition.backend,
      liveReload,
      ...(record
        ? {
            published: {
              ...(record.revision !== undefined
                ? { revision: record.revision }
                : {}),
              publishedAt: record.publishedAt,
            },
          }
        : {}),
      pendingRestart: [],
      pendingRestartAll: [],
      shadowedDeploymentPaths: [],
      orphans: [],
      errors: [],
    };
    if (!liveReload) return status;
    const deploymentRevision = configPath
      ? await readFile(configPath).then(sha256, () => undefined)
      : undefined;
    const view = await this.registry.withAppConfig(appId, (config) => {
      const current = config?.status?.();
      if (!config || !current) return {};
      const shadowed = new Map<
        string,
        NonNullable<ReturnType<typeof shadowedPath>>
      >();
      for (const layer of config.layers?.().deployment ?? [])
        for (const key of leafPaths(layer.values)) {
          if (shadowed.has(key)) continue;
          const found = shadowedPath(key, config.provenance?.(key));
          if (found) shadowed.set(key, found);
        }
      return {
        storeRevision: current.revision,
        pendingRestart: [...current.pendingRestart],
        pendingRestartAll: [...current.pendingRestartAll],
        shadowedDeploymentPaths: [...shadowed.values()],
        orphans: current.warnings
          .filter((warning) => warning.code === 'CONFIG_STORE_ORPHAN')
          .map((warning) => warning.path),
        // A validator's message may quote the value it refused: only the path and a fixed reason leave the Host.
        errors: hostIssues(current.errors).map((issue) => ({
          path: issue.path,
          reason: issue.message,
        })),
      };
    });
    if (view === null) return null;
    return {
      ...status,
      ...(deploymentRevision ? { deploymentRevision } : {}),
      ...view,
    };
  }

  /**
   * Keep a file published since the same deployment while it still holds what was published.
   */
  private async shouldWriteConfig(
    appId: string,
    revision: string,
    target: string,
  ): Promise<boolean> {
    const record = await readPublishedRecord(this.deploymentsDir, appId);
    if (record) {
      if (
        record.baseSpecRevision === revision &&
        (await currentPublishedRecord(this.deploymentsDir, appId, target))
      ) {
        this.diagnostic.info(
          'Keeping the configuration published since the deployment',
          { appId, revision: record.revision },
        );
        return false;
      }
      if (
        record.revision !== undefined &&
        compareRevisions(record.revision, revision) > 0
      )
        this.diagnostic.warn(
          'CONFIG_REVISION_REGRESSION: the deployment configuration is older than the one published; using the deployment',
          {
            appId,
            deploymentRevision: revision,
            publishedRevision: record.revision,
          },
        );
    }
    return true;
  }

  /** After a deployment switched: forgets a publish whose file the App no longer runs with as published. */
  private async settlePublished(
    appId: string,
    configPath: string | undefined,
  ): Promise<void> {
    this.clearNeedsAttention(appId);
    const record = await readPublishedRecord(this.deploymentsDir, appId);
    if (!record) return;
    if (
      configPath &&
      (await currentPublishedRecord(this.deploymentsDir, appId, configPath))
    )
      return;
    await removePublishedRecord(this.deploymentsDir, appId);
    await this.volumes
      .removeConfigBackups(appId, record.configPath)
      .catch(() => undefined);
  }

  restartApp(
    appId: string,
    options: HostRestartAppOptions = {},
  ): Promise<HostStatus> {
    return this.enqueue(async () => {
      if (!this.registry.isActive(appId))
        throw new Error(`App "${appId}" is not running`);
      const { runtimeVersion } = options;
      // A runtime's own request that waited behind a deployment: the runtime it meant is gone, so is the request.
      if (
        runtimeVersion !== undefined &&
        this.registry.snapshot(appId)?.version !== runtimeVersion
      )
        return this.getStatus();
      await this.registry.reload(appId, {
        reason: options.reason
          ? `host app restart: ${options.reason}`
          : 'host app restart',
        ...(runtimeVersion !== undefined ? { runtimeVersion } : {}),
      });
      this.clearNeedsAttention(appId);
      return this.getStatus();
    });
  }

  isBusy(): boolean {
    return this.busy || this.queue.length > 0;
  }

  getStatus(): HostStatus {
    const deployments = [...this.statuses.values()]
      .map((status) => {
        const app = this.registry.snapshot(status.appId) ?? null;
        const spec = this.specs.get(status.appId);
        return {
          ...status,
          scopeId: spec?.scope?.id ?? null,
          operationId: spec?.operationId ?? null,
          version: app?.desiredVersion ?? spec?.artifact.version ?? null,
          artifact: spec?.artifact.checksum ?? null,
          app,
          lifecycle: this.registry.lifecycle(status.appId) ?? null,
          observedState:
            status.observedState === 'failed'
              ? 'failed'
              : app
                ? 'running'
                : status.observedState === 'running'
                  ? 'stopped'
                  : status.observedState,
        } satisfies HostDeploymentStatus;
      })
      .sort((a, b) => a.id.localeCompare(b.id));
    return {
      mode: 'managed',
      runtime: readHostRuntime(),
      ready:
        this.reconciledRevision > 0 &&
        deployments.every(
          (deployment) =>
            deployment.observedState !== 'failed' || deployment.app !== null,
        ),
      desiredRevision: this.desiredRevision,
      reconciledRevision: this.reconciledRevision,
      deployments,
      counters: (() => {
        const metrics = this.registry.getMetrics();
        const memory = this.registry.memoryUsage();
        return {
          activations: metrics.activations,
          idleStops: metrics.idleEvictions,
          dormancies: metrics.dormancies,
          materializations: metrics.materializations,
          capacityStops: metrics.capacityEvictions,
          startupTimeouts: metrics.startupTimeouts,
          memory,
          startCapacity: this.registry.startCapacity(memory),
          inactiveRevisions: this.registry.inactiveRevisions(),
          rotationPending: this.registry.isRotationPending(),
          maxActiveApps: this.registry.activeAppLimit(),
          operationsInFlight: this.registry.pendingOperationCount(),
        };
      })(),
    };
  }

  private async applyDeploymentSetUnlocked(
    deploymentSet: HostDeploymentSet,
    restoring = false,
    check?: (spec: HostDeploymentSpec) => DeploymentIssue | undefined,
  ): Promise<ApplyDeploymentSetResult> {
    const partial = restoring && deploymentSet?.partial === true;
    if (partial) {
      validateSetEnvelope(deploymentSet, true);
    } else {
      validateDeploymentSet(deploymentSet);
      for (const spec of deploymentSet.deployments) {
        const issue = this.deploymentIdIssue(spec);
        if (issue) throw new Error(issue.error);
      }
    }
    const setPayload = deploymentSetPayload(deploymentSet, restoring);
    if (deploymentSet.revision < this.desiredRevision) {
      return {
        accepted: false,
        status: this.getStatus(),
        ...(partial && { rejected: [] }),
      };
    }

    if (deploymentSet.revision === this.desiredRevision) {
      if (this.lastSetPayload !== setPayload) {
        const message = `Deployment set revision ${deploymentSet.revision} cannot be changed`;
        throw partial
          ? new HostManagementError(message, 'DEPLOYMENT_SET_REVISION_CONFLICT')
          : new Error(message);
      }
      if (partial)
        return { accepted: false, status: this.getStatus(), rejected: [] };
    }

    const { deployments, rejected } = partial
      ? this.preflightWholeHostRestore(deploymentSet.deployments, check)
      : { deployments: deploymentSet.deployments, rejected: [] };
    const accepted = deploymentSet.revision > this.desiredRevision;
    if (accepted) {
      this.desiredRevision = deploymentSet.revision;
      this.lastSetPayload = setPayload;
      for (const spec of deployments) {
        if (!this.statuses.has(spec.id) && spec.desiredState === 'running') {
          this.markPending(deploymentSet.revision, spec);
        }
      }
      const desiredIds = new Set(deployments.map((spec) => spec.id));
      const protectedIds = rejectedIdentities(rejected);
      for (const [id, status] of this.statuses) {
        if (
          !desiredIds.has(id) &&
          !protectedIds.deploymentIds.has(id) &&
          !protectedIds.appIds.has(status.appId)
        ) {
          const definition = this.definitionForDisposal(status.appId);
          await this.registry.unregister(status.appId, {
            reason: `deployment ${id} removed from deployment set`,
          });
          if (definition) await this.disposeService(definition, false);
          this.statuses.delete(id);
          this.specs.delete(status.appId);
        }
      }
    }

    for (const spec of deployments) {
      await this.reconcileDeployment(deploymentSet.revision, spec, restoring);
    }
    this.reconciledRevision = deploymentSet.revision;
    return { accepted, status: this.getStatus(), ...(partial && { rejected }) };
  }

  private async reconcileDeployment(
    revision: number,
    spec: HostDeploymentSpec,
    restoring: boolean = false,
    deploying: boolean = false,
  ): Promise<void> {
    // Copies of configuration a check or a backup was taking when the Host stopped are not used by anyone now.
    if (restoring)
      await this.volumes
        .removeIsolatedConfigs(spec.appId)
        .catch((error: unknown) =>
          this.diagnostic.warn(
            'Failed to remove leftover configuration copies',
            {
              appId: spec.appId,
              error,
            },
          ),
        );
    if (spec.desiredState !== 'stopped' && spec.backend !== 'in-process') {
      await this.reconcileService(revision, spec, restoring, deploying);
      return;
    }
    if (spec.desiredState === 'stopped') {
      await this.registry.unregister(spec.appId, {
        reason: `deployment ${spec.id} stopped`,
      });
      // Keep the deployed resource identity; a restored stopped service has only its supplied spec.
      if (!this.specs.has(spec.appId)) this.specs.set(spec.appId, spec);
      this.statuses.set(spec.id, {
        id: spec.id,
        appId: spec.appId,
        desiredState: spec.desiredState,
        observedState: 'stopped',
        revision,
        cacheHit: this.statuses.get(spec.id)?.cacheHit ?? null,
        app: null,
        error: null,
      });
      return;
    }

    this.markPending(revision, spec);
    try {
      if (!this.registry.backendKinds().includes(spec.backend)) {
        throw new Error(
          `App backend "${spec.backend}" is not available on this host`,
        );
      }
      deploymentLog('resolving', 'Resolving release artifact');
      const saved = restoring
        ? await this.readLifecycleState(spec.appId)
        : null;
      let restoredDormant = false;
      let artifact: ResolvedArtifact;
      if (restoring) {
        try {
          artifact = await this.artifactResolver.restore(spec.artifact);
        } catch (error) {
          // A dormant App has no expanded release by design: register it as it was, to be prepared on its next request.
          if (
            !saved?.dormant ||
            !saved.definition ||
            saved.checksum !== spec.artifact.checksum.toLowerCase()
          )
            throw error;
          restoredDormant = true;
          artifact = {
            reference: spec.artifact,
            definition: saved.definition,
            cacheHit: true,
            commit: () => Promise.resolve(),
            rollback: () => Promise.resolve(),
          };
        }
      } else {
        artifact = await this.artifactResolver.resolve(spec.artifact);
        this.registry.markMaterialized(spec.appId);
      }
      let result;
      const previousConfigPath = this.registry.definition(
        spec.appId,
      )?.configPath;
      // The file this deployment wrote, which a failure removes; a published file it kept is never removed.
      let candidateConfigPath: string | undefined;
      try {
        deploymentCheckpoint();
        deploymentLog(
          'preparing',
          'Preparing application configuration and persistent storage',
          { cacheHit: artifact.cacheHit },
        );
        const dataDir = await this.volumes.prepareStorageDir(spec.appId);
        const definition: AppDefinition = {
          ...artifact.definition,
          deploymentId: spec.operationId,
          managedConfig: true,
          logging: spec.logging,
          id: spec.appId,
          appName: spec.appId,
          basePath: spec.basePath ?? artifact.definition.basePath,
          backend: spec.backend,
          isolation: spec.backend,
          dataDir,
          env: spec.env ? { ...spec.env } : undefined,
          resourcePolicy: this.lifecyclePolicy(artifact.definition, spec),
        };
        const prepared = await this.prepareConfig(
          spec,
          undefined,
          restoredDormant ? undefined : definition,
        );
        const configPath = prepared.path;
        if (prepared.written) candidateConfigPath = configPath;
        beginDeploymentSwitch();
        deploymentLog('switching', 'Switching application');
        deploymentLog('starting', 'Activating application');
        const wasRegistered = this.registry.has(spec.appId);
        result = await this.registry.replaceDefinition(
          { ...definition, configPath },
          {
            activate:
              !restoredDormant && (spec.activation ?? 'lazy') === 'eager',
            reason: `deployment ${spec.id} revision ${revision}`,
          },
        );
        if (restoredDormant) this.registry.markDormant(spec.appId);
        else if (saved?.dormant)
          await this.writeLifecycleState(spec.appId, {
            ...saved,
            dormant: false,
            definition: undefined,
          }).catch(() => undefined);
        if (saved?.lastAccessedAt) {
          // A restarted Host keeps counting from the persisted access; a live one never moves it back.
          if (wasRegistered)
            this.registry.touch(spec.appId, saved.lastAccessedAt);
          else
            this.registry.restoreLastAccess(spec.appId, saved.lastAccessedAt);
        } else if (!restoring)
          await this.writeLifecycleState(spec.appId, {
            formatVersion: 1,
            lastAccessedAt: this.registry.lastAccessedAt(spec.appId),
            dormant: false,
          }).catch(() => undefined);
        deploymentLog('switching', 'Application definition accepted', {
          activated: Boolean(result.app),
        });
        await artifact.commit();
        this.specs.set(spec.appId, spec);
        await this.settlePublished(spec.appId, configPath);
        if (previousConfigPath && previousConfigPath !== configPath) {
          await this.volumes
            .removeConfig(spec.appId, previousConfigPath)
            .catch((error: unknown) => {
              this.diagnostic.warn(
                'Failed to clean up previous app configuration',
                {
                  appId: spec.appId,
                  error,
                },
              );
            });
        }
      } catch (error) {
        deploymentFailure(error);
        // A capacity refusal says nothing about the release: keep its expanded revision so the retry after a
        // recycle, or after the Host restarts, reuses it by checksum instead of extracting it again. Revision
        // pruning on the next accepted deployment still bounds what is left behind.
        const keepArtifact =
          deploymentErrorCode(error) === 'APP_CAPACITY_EXCEEDED';
        deploymentLog(
          'cleaning',
          keepArtifact
            ? 'Keeping expanded artifact for a capacity retry; removing rejected configuration'
            : 'Removing rejected artifact and configuration',
          { err: error },
        );
        if (!keepArtifact) await artifact.rollback();
        if (candidateConfigPath && candidateConfigPath !== previousConfigPath) {
          await this.volumes
            .removeConfig(spec.appId, candidateConfigPath)
            .catch((cleanupError: unknown) => {
              this.diagnostic.warn(
                'Failed to clean up candidate app configuration',
                {
                  appId: spec.appId,
                  error: cleanupError,
                },
              );
            });
        }
        throw error;
      }
      this.specs.set(spec.appId, spec);
      this.statuses.set(spec.id, {
        id: spec.id,
        appId: spec.appId,
        desiredState: spec.desiredState,
        observedState: result.app ? 'running' : 'stopped',
        revision,
        cacheHit: artifact.cacheHit,
        app: result.app,
        error: null,
      });
    } catch (error) {
      if (error instanceof DeploymentCancelledError) throw error;
      deploymentFailure(error);
      if (error instanceof DeploymentCancelledError) throw error;
      this.statuses.set(spec.id, {
        id: spec.id,
        appId: spec.appId,
        desiredState: spec.desiredState,
        observedState: 'failed',
        revision,
        cacheHit: null,
        app: this.registry.snapshot(spec.appId) ?? null,
        error: fullErrorMessage(error),
        errorCode: deploymentErrorCode(error),
      });
    }
  }

  /** The external-service backend of a definition or spec, or null for an in-process one. */
  private serviceBackend(
    backend: AppDefinition['backend'],
  ): ServiceBackend | null {
    if (backend === 'in-process') return null;
    const found = this.registry
      .listBackends()
      .find((candidate) => candidate.kind === backend);
    if (!found || !isServiceBackend(found))
      throw new Error(`App backend "${backend}" is not available on this host`);
    return found;
  }

  private serviceDefinition(
    spec: HostDeploymentSpec,
    configPath?: string,
  ): AppDefinition {
    return {
      id: spec.appId,
      appName: spec.appId,
      deploymentId: spec.operationId,
      managedConfig: true,
      ...(spec.logging ? { logging: spec.logging } : {}),
      basePath: spec.basePath ?? `/${spec.appId}`,
      enabled: true,
      backend: spec.backend,
      isolation: spec.backend,
      configVersion: 'v1',
      tier: 'warm',
      desiredVersion: spec.artifact.version,
      ...(configPath ? { configPath } : {}),
      backendOptions: serviceOptions(spec),
      ...(spec.hostname ? { hostname: spec.hostname } : {}),
      env: managedServiceEnv(spec),
      resourcePolicy: this.lifecyclePolicy(
        { resourcePolicy: undefined } as AppDefinition,
        spec,
      ),
    };
  }

  /** Stopped services have no routable registry entry; their spec still identifies resources to remove. */
  private definitionForDisposal(appId: string): AppDefinition | undefined {
    const registered = this.registry.definition(appId);
    if (registered) return registered;
    const spec = this.specs.get(appId);
    if (!spec || spec.backend === 'in-process') return undefined;
    const configPath =
      spec.config?.content !== undefined
        ? path.join(
            this.volumes.volumesDir,
            appId,
            'configs',
            `config.${spec.config.revision ?? spec.id}.yml`,
          )
        : spec.config
          ? (spec.config.path ?? this.volumes.configPath(appId))
          : undefined;
    return this.serviceDefinition(spec, configPath);
  }

  /** Removes what an external-service backend ran a removed App on; in-process Apps have nothing there. */
  private async disposeService(
    definition: AppDefinition,
    purgeData: boolean,
  ): Promise<void> {
    if (definition.backend === 'in-process') return;
    try {
      await this.serviceBackend(definition.backend)?.dispose(definition, {
        purgeData,
      });
    } catch (error) {
      this.diagnostic.warn('Failed to remove the service of a removed app', {
        appId: definition.id,
        error,
      });
    }
  }

  /**
   * An App on an external-service backend: no release to unpack here, the backend runs it from `backendOptions`. Its
   * file configuration is still written to its volume, which the backend copies into the service. A restored App whose
   * service still runs is adopted at once; one whose service is gone is registered dormant when it may be.
   */
  private async reconcileService(
    revision: number,
    spec: HostDeploymentSpec,
    restoring: boolean,
    deploying: boolean,
  ): Promise<void> {
    this.markPending(revision, spec);
    const previousConfigPath = this.registry.definition(spec.appId)?.configPath;
    let candidateConfigPath: string | undefined;
    try {
      if (!spec.scope?.backend || spec.scope.backend === 'in-process')
        throw new Error(
          `Deployment "${spec.id}" runs on an external-service backend and needs a scope naming it`,
        );
      const backend = this.serviceBackend(spec.backend)!;
      if (backend.name !== spec.scope.backend)
        throw new Error(
          `This Host offers no "${spec.scope.backend}" backend for deployment "${spec.id}"`,
        );
      deploymentCheckpoint();
      deploymentLog('preparing', 'Preparing application configuration');
      const service = this.serviceDefinition(spec);
      const prepared = await this.prepareConfig(spec, undefined, service);
      const configPath = prepared.path;
      // Only a file this deployment wrote is removed on failure; a published file it kept stays.
      if (prepared.written) candidateConfigPath = configPath;
      const definition = { ...service, configPath };
      const found = restoring ? await backend.inspect(definition) : null;
      if (deploying && backend.beforeDeploy) {
        deploymentLog('preparing', 'Running pre-deployment tasks');
        await backend.beforeDeploy(definition);
      }
      beginDeploymentSwitch();
      deploymentLog('switching', 'Switching application');
      deploymentLog('starting', 'Activating application');
      const result = await this.registry.replaceDefinition(definition, {
        activate:
          found === 'running' ||
          (found !== 'absent' && (spec.activation ?? 'lazy') === 'eager') ||
          (found === 'absent' &&
            !(spec.dormantAfterMs && spec.dormantAfterMs > 0) &&
            (spec.activation ?? 'lazy') === 'eager'),
        reason: `deployment ${spec.id} revision ${revision}`,
      });
      if (found === 'absent' && !result.app && spec.dormantAfterMs)
        this.registry.markDormant(spec.appId);
      if (previousConfigPath && previousConfigPath !== configPath)
        await this.volumes
          .removeConfig(spec.appId, previousConfigPath)
          .catch(() => undefined);
      deploymentLog('switching', 'Application definition accepted', {
        activated: Boolean(result.app),
      });
      this.specs.set(spec.appId, spec);
      await this.settlePublished(spec.appId, configPath);
      this.statuses.set(spec.id, {
        id: spec.id,
        appId: spec.appId,
        desiredState: spec.desiredState,
        observedState: result.app ? 'running' : 'stopped',
        revision,
        cacheHit: null,
        app: result.app,
        error: null,
      });
    } catch (error) {
      deploymentFailure(error);
      if (candidateConfigPath && candidateConfigPath !== previousConfigPath)
        await this.volumes
          .removeConfig(spec.appId, candidateConfigPath)
          .catch(() => undefined);
      if (error instanceof DeploymentCancelledError) throw error;
      this.statuses.set(spec.id, {
        id: spec.id,
        appId: spec.appId,
        desiredState: spec.desiredState,
        observedState: 'failed',
        revision,
        cacheHit: null,
        app: this.registry.snapshot(spec.appId) ?? null,
        error: fullErrorMessage(error),
        errorCode: deploymentErrorCode(error),
      });
    }
  }

  private markPending(revision: number, spec: HostDeploymentSpec): void {
    this.statuses.set(spec.id, {
      id: spec.id,
      appId: spec.appId,
      desiredState: spec.desiredState,
      observedState: 'pending',
      revision,
      cacheHit: null,
      app: this.registry.snapshot(spec.appId) ?? null,
      error: null,
    });
  }

  private enqueue<T>(
    operation: () => Promise<T>,
    onCancel?: (reject: (error: Error) => void) => void,
  ): Promise<T> {
    const result = new Promise<T>((resolve, reject) => {
      const job = {
        run: async (): Promise<void> => {
          try {
            resolve(await operation());
          } catch (error) {
            reject(error instanceof Error ? error : new Error(String(error)));
          }
        },
      };
      onCancel?.((error) => {
        const index = this.queue.indexOf(job);
        if (index >= 0) this.queue.splice(index, 1);
        reject(error);
      });
      this.queue.push(job);
    });
    queueMicrotask(() => {
      void this.drainQueue();
    });
    return result;
  }

  private async drainQueue(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      for (let job; (job = this.queue.shift());) {
        await job.run();
        this.notifyQueue();
      }
    } finally {
      this.busy = false;
    }
  }

  private nextRevision(): number {
    this.desiredRevision += 1;
    return this.desiredRevision;
  }

  private requireStatus(appId: string): HostDeploymentStatus {
    const status = [...this.statuses.values()].find(
      (candidate) => candidate.appId === appId,
    );
    if (!status) throw new Error(`Deployment for app "${appId}" was not found`);
    return status;
  }

  private assertDeploymentIdentity(deployment: HostDeploymentSpec): void {
    const issue = this.identityIssue(deployment);
    if (issue) throw new Error(issue.error);
  }

  private deploymentIdIssue(
    deployment: HostDeploymentSpec,
  ): DeploymentIssue | undefined {
    const statusById = this.statuses.get(deployment.id);
    if (statusById && statusById.appId !== deployment.appId) {
      return {
        errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT',
        error: `Deployment "${deployment.id}" cannot change app ID from "${statusById.appId}" to "${deployment.appId}"`,
      };
    }
  }

  private identityIssue(
    deployment: HostDeploymentSpec,
    byAppId?: ReadonlyMap<string, HostDeploymentStatus>,
  ): DeploymentIssue | undefined {
    const issue = this.deploymentIdIssue(deployment);
    if (issue) return issue;
    const statusByAppId = byAppId
      ? byAppId.get(deployment.appId)
      : [...this.statuses.values()].find(
          (status) => status.appId === deployment.appId,
        );
    if (statusByAppId && statusByAppId.id !== deployment.id) {
      return {
        errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT',
        error: `App "${deployment.appId}" is already managed by deployment "${statusByAppId.id}"`,
      };
    }
  }

  private preflightWholeHostRestore(
    specs: HostDeploymentSpec[],
    check?: (spec: HostDeploymentSpec) => DeploymentIssue | undefined,
  ) {
    // Whole-Host sets replace omitted deployments, so an App can change deployment IDs.
    const result = filterDeployments(
      specs,
      (spec) => check?.(spec) ?? this.deploymentIdIssue(spec),
    );
    if (!result.rejected.length) return result;

    // If a rejected entry names the old ID, its App must stay in place even when
    // another entry requests that App under a new ID.
    const reserved = new Map<string, string>();
    for (const item of result.rejected) {
      const status =
        item.deploymentId === null
          ? undefined
          : this.statuses.get(item.deploymentId);
      if (status) reserved.set(status.appId, status.id);
    }
    if (!reserved.size) return result;
    const indexes = new Map(specs.map((spec, index) => [spec, index]));
    result.deployments = result.deployments.filter((spec) => {
      const oldId = reserved.get(spec.appId);
      if (oldId === undefined || oldId === spec.id) return true;
      result.rejected.push({
        index: indexes.get(spec)!,
        appId: spec.appId,
        deploymentId: spec.id,
        errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT',
        error: `App "${spec.appId}" is already managed by deployment "${oldId}"`,
      });
      return false;
    });
    result.rejected.sort((a, b) => a.index - b.index);
    return result;
  }

  private preflightRestore(
    specs: HostDeploymentSpec[],
    check?: (spec: HostDeploymentSpec) => DeploymentIssue | undefined,
  ) {
    const byAppId = new Map<string, HostDeploymentStatus>();
    for (const status of this.statuses.values()) {
      if (!byAppId.has(status.appId)) byAppId.set(status.appId, status);
    }
    return filterDeployments(
      specs,
      (spec) => check?.(spec) ?? this.identityIssue(spec, byAppId),
    );
  }
}

function managedServiceEnv(
  spec: HostDeploymentSpec,
): Readonly<Record<string, string>> {
  return { ...spec.env, NOCOBASE_HOST_MANAGED_CONFIG: 'true' };
}

function sameEnv(
  a: Readonly<Record<string, string>> | undefined,
  b: Readonly<Record<string, string>> | undefined,
): boolean {
  const left = Object.entries(a ?? {});
  if (left.length !== Object.keys(b ?? {}).length) return false;
  return left.every(([key, value]) => b?.[key] === value);
}

/**
 * What an external-service backend needs to run a spec, as `AppDefinition.backendOptions`: the scope whose settings and
 * credentials it uses, the App's settings on top of the scope's, the release (its version and images) and how it is
 * reached. No credentials: those stay with the scope.
 */
function serviceOptions(spec: HostDeploymentSpec): Record<string, unknown> {
  return {
    scope: spec.scope?.id ?? null,
    config: { ...spec.scope?.backendConfig, ...spec.backendConfig },
    deploymentId: spec.operationId ?? spec.id,
    release: {
      version: spec.artifact.version,
      checksum: spec.artifact.checksum.toLowerCase(),
    },
    images: spec.images ?? [],
    configFile: spec.config !== undefined,
    routing: spec.hostname ? 'subdomain' : 'path',
  };
}

function unchangedPublish(revision: string): PublishAppConfigResult {
  return {
    ok: true,
    revision,
    applied: [],
    pendingRestart: [],
    pendingRestartAll: [],
    shadowed: [],
    changedNamespaces: [],
  };
}

/** The issues a failed reload reports, without values: a configuration refusal's own, or one naming the failure. */
function reloadIssues(error: unknown): ReturnType<typeof hostIssues> {
  const issues = (error as { issues?: unknown } | null)?.issues;
  if (Array.isArray(issues) && issues.length > 0)
    return hostIssues(issues, 'error');
  return [
    {
      path: '',
      message: 'The App could not reload the configuration',
      level: 'error',
    },
  ];
}

/** What a log may say about a configuration error: its kind, never its message or the issues it carries. */
function errorKind(error: unknown): string {
  return error instanceof Error ? error.name : 'Error';
}
