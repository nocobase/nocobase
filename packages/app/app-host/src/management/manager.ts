import { DeploymentCancelledError } from '../deployment-control.js';
import type { JournalPage, JournalQuery, Logger } from '@nocobase/logging';
import type { DeploymentLogListener } from './../deployment-log.js';
/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { ArtifactResolver } from '../artifact-resolver.ts';
import type { AppConfigReloadResult } from '@nocobase/app-server/config';
import type { AppRuntimeRegistry } from '../app-registry.ts';
import type { DeploymentCatalog } from '../deployment/catalog.ts';
import {
  StandaloneReconciler,
  type StandaloneReconcileResult,
} from '../deployment/standalone-reconciler.ts';
import type { AppHostMode } from '../host-mode.ts';
import { ManagedReconciler } from './managed-reconciler.ts';
import type { OperationLog } from './operation-log.ts';
import { HostManagementError, ManagedScopes, UNSCOPED } from './scopes.ts';
import { readHostRuntime } from './runtime.ts';
import {
  isHostCapacityPolicy,
  readCapacityPolicy,
  writeCapacityPolicy,
} from './capacity-policy.ts';
import type {
  ApplyDeploymentSetResult,
  HostBackup,
  HostBackupOptions,
  HostRestoreOptions,
  HostRestoreResult,
  HostDeploymentSpec,
  HostDeploymentSet,
  HostCapacityPolicy,
  HostDescription,
  HostOperation,
  AppConfigHostStatus,
  HostRestartAppOptions,
  PublishAppConfigOptions,
  PublishAppConfigResult,
  HostCancelResult,
  HostDeploymentProgress,
  HostScope,
  HostScopeCheck,
  HostStatus,
  HostStatusQuery,
} from './types.ts';

/**
 * The Host management service: what a control plane (the Hub, release management) calls to run Apps on a Host.
 *
 * A control plane with several environments names one in a set or a deployment (`scope`): the set then replaces only
 * that scope's Apps under the scope's own revision, an App belongs to one scope, a deployment with an operation ID runs
 * at most once and its outcome stays readable through `getOperation`, also after either side restarted, and the scope
 * names the backend its Apps run on (`describeHost` lists them) with that backend's settings and credentials. Without
 * a scope every call behaves as it did before scopes existed.
 */
export interface HostManagementService {
  /** Pause new revision loads, or reserve the Host for rotation with an optional bounded request drain. */
  prepareRotation?(options: {
    pauseOnly?: boolean;
    ignoreConnections?: boolean;
    /** Gate incoming requests even while responses are active, then drain for this many milliseconds. */
    drainTimeoutMs?: number;
    resume?: boolean;
    clearPause?: boolean;
  }): Promise<boolean>;
  cancelDeployment(
    operationId: string,
    appId: string,
    options?: { scope?: HostScope; queuedOnly?: boolean },
  ): Promise<HostCancelResult>;
  deploymentProgress(
    operationId: string,
    appId: string,
    options?: { scope?: HostScope },
  ): Promise<HostDeploymentProgress | null>;

  restoreDeploymentSet(
    deploymentSet: HostDeploymentSet,
  ): Promise<ApplyDeploymentSetResult>;
  reloadAppConfig(appId: string): Promise<AppConfigReloadResult | null>;
  /**
   * Publishes a running App's configuration file after the App checked it, with the previous file kept as a backup
   * and put back when the reload fails (managed mode). A refusal is a result, not an error, and changes nothing.
   */
  publishAppConfig(
    appId: string,
    content: string,
    options?: PublishAppConfigOptions,
  ): Promise<PublishAppConfigResult>;
  /** Where a running App's configuration stands, without values; null when the App does not run (managed mode). */
  getAppConfigStatus(appId: string): Promise<AppConfigHostStatus | null>;
  applyDeploymentSet(
    deploymentSet: HostDeploymentSet,
  ): Promise<ApplyDeploymentSetResult>;
  applyDeployment(
    deployment: HostDeploymentSpec,
    listener?: DeploymentLogListener,
  ): Promise<HostStatus>;
  startDeployment(deployment: HostDeploymentSpec): Promise<HostStatus>;
  stopDeployment(appId: string): Promise<HostStatus>;
  /** Removes the App and, unless `purgeData` is false, its data. */
  removeDeployment(
    appId: string,
    options?: { purgeData?: boolean },
  ): Promise<HostStatus>;
  /** Removes the App and its business data, keeping its backups. Pass the scope of external-service Apps for retries. */
  removeDeploymentKeepingBackups?(
    appId: string,
    options?: { scope?: HostScope },
  ): Promise<HostStatus>;
  /** The Host's status, or one scope's or some Apps' part of it. */
  getStatus(query?: HostStatusQuery): Promise<HostStatus>;
  restartApp(
    appId: string,
    options?: HostRestartAppOptions,
  ): Promise<HostStatus>;
  /**
   * How a deployment with this operation ID ended, from the operation log that outlives the Host process; null when
   * the Host never recorded it. Pass the deployment's scope.
   */
  getOperation(
    operationId: string,
    options?: { scope?: HostScope },
  ): Promise<HostOperation | null>;
  /** The Host's identity and the backends its Apps can run on. */
  describeHost(): Promise<HostDescription>;
  /** Replace the policy for this managed Host and persist it before returning. */
  setCapacityPolicy?(policy: HostCapacityPolicy): Promise<HostCapacityPolicy>;
  /** Whether a scope's backend settings and credentials work, without changing the scope. */
  checkScope(scope: HostScope): Promise<HostScopeCheck>;
  /** An App's runtime log. */
  readAppLogs(appId: string, query: JournalQuery): Promise<JournalPage>;
  /**
   * Backs an App's databases and files up with its own `backup` commands, while it runs or (`offline`) while it is
   * stopped, and answers the verified archive's record. Runs at most once per operation ID, which names the backup;
   * `getOperation` answers its outcome (`result`) after either side restarted. Offered where the App's backend says
   * `capabilities.backup`; a release without the commands fails with `BACKUP_COMMAND_UNAVAILABLE`.
   */
  createBackup?(appId: string, options: HostBackupOptions): Promise<HostBackup>;
  /**
   * Restores one of an App's backups: stops the App, restores its data with the given deployment's release (the one
   * the backup was taken with, also when that release is no longer offered) and deploys it. Runs at most once per
   * operation ID. A failure leaves the App stopped, with the command's code and report in the error.
   */
  restoreBackup?(
    appId: string,
    options: HostRestoreOptions,
  ): Promise<HostRestoreResult>;
  /** Removes one of an App's backups. */
  deleteBackup?(
    appId: string,
    backupId: string,
    options?: { scope?: HostScope },
  ): Promise<{ deleted: boolean }>;
}

export interface HostManagerOptions {
  /** Close remaining HTTP connections after a reserved rotation exhausts its request drain. */
  closeRequests?: () => void;
  logger?: Logger;
  mode: AppHostMode;
  registry: AppRuntimeRegistry;
  deploymentCatalog: DeploymentCatalog;
  artifactResolver: ArtifactResolver;
  /** Where a managed Host records deployment outcomes; in memory when omitted. */
  operations?: OperationLog;
  controlDir?: string;
}

type HostModeState =
  | { mode: 'standalone'; reconciler: StandaloneReconciler }
  | {
      mode: 'managed';
      reconciler: ManagedReconciler;
      scopes: ManagedScopes;
    };

export class HostManager implements HostManagementService {
  private readonly controlDir?: string;
  private capacityPolicyWrite?: Promise<HostCapacityPolicy>;
  private readonly admissions = new Map<
    string,
    {
      appId: string;
      waiting: boolean;
      cancelled: boolean;
      work?: Promise<HostStatus>;
    }
  >();

  cancelDeployment(
    operationId: string,
    appId: string,
    options: { scope?: HostScope; queuedOnly?: boolean } = {},
  ): Promise<HostCancelResult> {
    if (this.state.mode !== 'managed')
      throw new Error('Deployments require managed host mode');
    const result = this.state.reconciler.cancelDeployment(
      operationId,
      appId,
      options.scope?.id,
      options.queuedOnly,
    );
    const admission = this.admissions.get(
      `${options.scope?.id ?? ''}\u0000${operationId}`,
    );
    if (
      result === 'notFound' &&
      admission?.appId === appId &&
      admission.waiting
    ) {
      admission.cancelled = true;
      return Promise.resolve('cancelled');
    }
    return Promise.resolve(result);
  }
  deploymentProgress(
    operationId: string,
    appId: string,
    options: { scope?: HostScope } = {},
  ): Promise<HostDeploymentProgress | null> {
    if (this.state.mode !== 'managed') return Promise.resolve(null);
    return Promise.resolve(
      this.state.reconciler.deploymentProgress(
        operationId,
        appId,
        options.scope?.id,
      ),
    );
  }

  publishAppConfig(
    appId: string,
    content: string,
    options?: PublishAppConfigOptions,
  ): Promise<PublishAppConfigResult> {
    if (this.state.mode !== 'managed')
      throw new Error('Configuration publishing requires managed host mode');
    this.state.scopes.assertAccepting();
    return this.state.reconciler.publishAppConfig(appId, content, options);
  }
  getAppConfigStatus(appId: string): Promise<AppConfigHostStatus | null> {
    if (this.state.mode !== 'managed')
      throw new Error('Configuration status requires managed host mode');
    return this.state.reconciler.getAppConfigStatus(appId);
  }
  restoreDeploymentSet(
    deploymentSet: HostDeploymentSet,
  ): Promise<ApplyDeploymentSetResult> {
    if (this.state.mode !== 'managed')
      throw new Error('Deployment restoration requires managed host mode');
    const { scopes, reconciler } = this.state;
    if (
      deploymentSet?.scope ||
      (deploymentSet?.partial === true && deploymentSet.scope !== undefined)
    )
      return deploymentSet.partial && deploymentSet.rotationRecovery === true
        ? this.registry.withoutCapacityEviction(() =>
            scopes.applySet(deploymentSet, true),
          )
        : scopes.applySet(deploymentSet, true);
    scopes.assertAccepting();
    return reconciler.restoreDeploymentSet(deploymentSet, (spec) =>
      scopes.ownershipIssue(UNSCOPED, spec.appId),
    );
  }
  reloadAppConfig(
    appId: string,
  ): ReturnType<HostManagementService['reloadAppConfig']> {
    if (this.state.mode === 'managed') this.state.scopes.assertAccepting();
    return this.registry.reloadAppConfig(appId);
  }
  private readonly registry: AppRuntimeRegistry;
  private readonly closeRequests: (() => void) | undefined;
  private readonly state: HostModeState;

  constructor(options: HostManagerOptions) {
    this.registry = options.registry;
    this.closeRequests = options.closeRequests;
    this.controlDir = options.controlDir;
    if (options.mode === 'standalone')
      this.state = {
        mode: 'standalone',
        reconciler: new StandaloneReconciler(
          options.deploymentCatalog,
          options.registry,
        ),
      };
    else {
      const reconciler = new ManagedReconciler({
        logger: options.logger,
        registry: options.registry,
        artifactResolver: options.artifactResolver,
        volumes: options.deploymentCatalog.volumes,
        deploymentsDir: options.deploymentCatalog.deploymentsDir,
      });
      this.state = {
        mode: 'managed',
        reconciler,
        scopes: new ManagedScopes({
          reconciler,
          registry: options.registry,
          appVolumesDir: options.deploymentCatalog.volumes.volumesDir,
          operations: options.operations,
        }),
      };
    }
    // An in-process App restarts itself through this Host (`AppScope.restartOrchestrator`).
    this.registry.setRestartHandler((appId, reason, runtimeVersion) =>
      this.restartApp(appId, { reason, runtimeVersion }),
    );
  }

  async initialize(): Promise<StandaloneReconcileResult | null> {
    if (this.state.mode === 'standalone')
      return this.state.reconciler.reconcile();
    if (this.controlDir) {
      const policy = await readCapacityPolicy(this.controlDir);
      if (policy) this.registry.setCapacityEviction(policy.evictIdleOnCapacity);
    }
    return null;
  }

  rescan(): Promise<StandaloneReconcileResult> {
    if (this.state.mode !== 'standalone') {
      throw new Error('Deployment directory scanning requires standalone mode');
    }
    return this.state.reconciler.reconcile();
  }

  applyDeploymentSet(
    deploymentSet: HostDeploymentSet,
  ): Promise<ApplyDeploymentSetResult> {
    if (this.state.mode !== 'managed') {
      throw new Error('Deployment sets require managed host mode');
    }
    if (deploymentSet?.scope)
      return this.state.scopes.applySet(deploymentSet, false);
    this.state.scopes.assertAccepting();
    return this.state.reconciler.applyDeploymentSet(deploymentSet);
  }

  applyDeployment(
    deployment: HostDeploymentSpec,
    listener?: DeploymentLogListener,
  ): Promise<HostStatus> {
    if (this.state.mode !== 'managed') {
      throw new Error('Deployments require managed host mode');
    }
    const { reconciler, scopes } = this.state;
    scopes.assertAccepting();
    const key = `${deployment.scope?.id ?? ''}\u0000${deployment.operationId ?? deployment.id}`;
    const existing = this.admissions.get(key);
    if (existing?.work && deployment.operationId) return existing.work;
    const admission: {
      appId: string;
      waiting: boolean;
      cancelled: boolean;
      work?: Promise<HostStatus>;
    } = { appId: deployment.appId, waiting: true, cancelled: false };
    this.admissions.set(key, admission);
    const beforeRun = (): void => {
      if (admission.cancelled) throw new DeploymentCancelledError();
      admission.waiting = false;
    };
    const work = deployment.scope
      ? scopes.applyDeployment(deployment, listener, beforeRun)
      : scopes.recordUnscoped(deployment, () => {
          beforeRun();
          return reconciler.applyDeployment(deployment, listener);
        });
    admission.work = work.finally(() => {
      if (this.admissions.get(key) === admission) this.admissions.delete(key);
    });
    return admission.work;
  }

  startDeployment(deployment: HostDeploymentSpec): Promise<HostStatus> {
    if (this.state.mode !== 'managed') {
      throw new Error('Deployments require managed host mode');
    }
    const { reconciler, scopes } = this.state;
    scopes.assertAccepting();
    if (deployment?.scope)
      return scopes.startDeployment(deployment, (spec) =>
        reconciler.startDeployment(spec),
      );
    return reconciler.startDeployment(deployment);
  }

  stopDeployment(appId: string): Promise<HostStatus> {
    if (this.state.mode !== 'managed') {
      throw new Error('Deployments require managed host mode');
    }
    this.state.scopes.assertAccepting();
    return this.state.reconciler.stopDeployment(appId);
  }

  async removeDeployment(
    appId: string,
    options: { purgeData?: boolean } = {},
  ): Promise<HostStatus> {
    if (this.state.mode !== 'managed') {
      throw new Error('Deployments require managed host mode');
    }
    this.state.scopes.assertAccepting();
    const status = await this.state.reconciler.removeDeployment(appId, options);
    this.state.scopes.forget(appId);
    return status;
  }

  removeDeploymentKeepingBackups(
    appId: string,
    options: { scope?: HostScope } = {},
  ): Promise<HostStatus> {
    if (this.state.mode !== 'managed') {
      throw new Error('Deployments require managed host mode');
    }
    return this.state.scopes.removeDeploymentKeepingBackups(
      appId,
      options.scope,
    );
  }

  getOperation(
    operationId: string,
    options: { scope?: HostScope } = {},
  ): Promise<HostOperation | null> {
    if (this.state.mode !== 'managed') return Promise.resolve(null);
    return this.state.scopes.getOperation(operationId, options.scope);
  }

  describeHost(): Promise<HostDescription> {
    if (this.state.mode !== 'managed')
      throw new Error('Host description requires managed host mode');
    return Promise.resolve({
      ...this.state.scopes.describe('managed'),
      ...(this.controlDir
        ? {
            capacityPolicy: {
              evictIdleOnCapacity: this.registry.getCapacityEviction(),
            },
          }
        : {}),
    });
  }

  async setCapacityPolicy(
    policy: HostCapacityPolicy,
  ): Promise<HostCapacityPolicy> {
    if (this.state.mode !== 'managed' || !this.controlDir)
      throw new HostManagementError(
        'Host capacity policy cannot be changed on this Host',
        'HOST_CAPACITY_POLICY_UNSUPPORTED',
      );
    this.state.scopes.assertAccepting();
    if (!isHostCapacityPolicy(policy))
      throw new HostManagementError(
        'Invalid Host capacity policy',
        'HOST_CAPACITY_POLICY_INVALID',
      );
    const value = { evictIdleOnCapacity: policy.evictIdleOnCapacity };
    const directory = this.controlDir;
    const write = Promise.resolve(this.capacityPolicyWrite)
      .catch(() => undefined)
      .then(async () => {
        await writeCapacityPolicy(directory, value);
        this.registry.setCapacityEviction(value.evictIdleOnCapacity);
        return value;
      });
    this.capacityPolicyWrite = write;
    try {
      return await write;
    } finally {
      if (this.capacityPolicyWrite === write)
        this.capacityPolicyWrite = undefined;
    }
  }

  checkScope(scope: HostScope): Promise<HostScopeCheck> {
    if (this.state.mode !== 'managed')
      throw new Error('Scopes require managed host mode');
    return this.state.scopes.check(scope);
  }

  readAppLogs(appId: string, query: JournalQuery): Promise<JournalPage> {
    if (this.state.mode !== 'managed')
      throw new Error('App logs require managed host mode');
    return this.state.scopes.logs(appId, query ?? {});
  }

  createBackup(appId: string, options: HostBackupOptions): Promise<HostBackup> {
    if (this.state.mode !== 'managed')
      throw new Error('Backups require managed host mode');
    return this.state.scopes.createBackup(appId, options);
  }

  restoreBackup(
    appId: string,
    options: HostRestoreOptions,
  ): Promise<HostRestoreResult> {
    if (this.state.mode !== 'managed')
      throw new Error('Backups require managed host mode');
    return this.state.scopes.restoreBackup(appId, options);
  }

  deleteBackup(
    appId: string,
    backupId: string,
    options: { scope?: HostScope } = {},
  ): Promise<{ deleted: boolean }> {
    if (this.state.mode !== 'managed')
      throw new Error('Backups require managed host mode');
    return this.state.scopes.deleteBackup(appId, backupId, options.scope);
  }

  async prepareRotation(options: {
    pauseOnly?: boolean;
    ignoreConnections?: boolean;
    /** Gate incoming requests even while responses are active, then drain for this many milliseconds. */
    drainTimeoutMs?: number;
    resume?: boolean;
    clearPause?: boolean;
  }): Promise<boolean> {
    if (
      options.drainTimeoutMs !== undefined &&
      (!Number.isSafeInteger(options.drainTimeoutMs) ||
        options.drainTimeoutMs < 0 ||
        options.drainTimeoutMs > 2_147_483_647)
    )
      throw new Error('Invalid Host request drain timeout');
    if (options.resume) {
      this.registry.resumeAfterRotationFailure(options.clearPause);
      return false;
    }
    if (options.pauseOnly) {
      this.registry.pauseNewRevisions();
      return false;
    }
    if (
      this.admissions.size ||
      this.capacityPolicyWrite ||
      (this.state.mode === 'managed' &&
        (this.state.reconciler.isBusy() || this.state.scopes.isBusy()))
    )
      return false;
    if (
      !this.registry.prepareRotation(
        options.ignoreConnections ?? false,
        options.drainTimeoutMs !== undefined,
      )
    )
      return false;
    if (options.drainTimeoutMs !== undefined) {
      const drained = await this.registry.drainIngress(options.drainTimeoutMs);
      if (!drained || options.ignoreConnections) this.closeRequests?.();
    }
    return true;
  }

  /**
   * Stops taking changes and waits (bounded) for the deployments under way to finish and record their outcome, as a
   * managed Host shuts down. Reads keep working.
   */
  async drain(timeoutMs: number): Promise<void> {
    if (this.state.mode === 'managed') {
      await this.state.scopes.drain(timeoutMs, this.capacityPolicyWrite);
      await this.state.scopes.close();
    }
  }

  /** Records what a restarted Host needs to keep counting idle and dormancy time (managed mode). */
  async persistLifecycleState(): Promise<void> {
    if (this.state.mode === 'managed')
      await this.state.reconciler.persistLifecycleState();
  }

  async getStatus(query?: HostStatusQuery): Promise<HostStatus> {
    if (this.state.mode === 'managed') {
      if (query?.scope || query?.appIds) return this.state.scopes.status(query);
      return this.state.reconciler.getStatus();
    }
    return {
      mode: 'standalone',
      runtime: readHostRuntime(),
      ready: true,
      desiredRevision: 0,
      reconciledRevision: 0,
      deployments: [],
    };
  }

  async restartApp(
    appId: string,
    options: HostRestartAppOptions = {},
  ): Promise<HostStatus> {
    if (this.state.mode === 'managed') {
      this.state.scopes.assertAccepting();
      return this.state.reconciler.restartApp(appId, options);
    }
    if (!this.registry.isActive(appId)) {
      throw new Error(`App "${appId}" is not running`);
    }
    await this.registry.reload(appId, {
      reason: options.reason
        ? `host app restart: ${options.reason}`
        : 'host app restart',
      ...(options.runtimeVersion !== undefined
        ? { runtimeVersion: options.runtimeVersion }
        : {}),
    });
    return this.getStatus();
  }
}
