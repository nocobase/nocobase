import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stringify } from 'yaml';
import { z } from 'zod';
import { AppHostSupervisor } from '@nocobase/app-host/supervisor';
import type { HostManagementService } from '@nocobase/app-host/management';
import {
  commandSchema,
  querySchema,
  mainMessageSchema,
  resultSchema,
  protocolVersion,
  daemonFeatures,
  supportsProtocolVersion,
  type Command,
  type Query,
  type Outcome,
  type Result,
  type DaemonMessage,
  type NodeIdentity,
  type HostStartupErrorCode,
} from '@nocobase/app-daemon-protocol';
import { writePrivateJson, type Settings } from './config.js';
import { RemoteRecovery, supportsRotation } from './recovery.js';
import { hostShutdownTimeoutMs } from './lock.js';
import { existsSync } from 'node:fs';
import { checkDatabaseReachable } from '@nocobase/app-daemon-protocol/network';
import {
  claimAppVolume,
  releaseAppVolume,
} from '@nocobase/app-daemon-protocol/volume-claims';
import { probeBackupTools, transferBackup } from './backups.js';
import { DaemonUpdates } from './updates.js';
import { ArtifactDownloads } from './main-client.js';

type OnLog = Parameters<HostManagementService['applyDeployment']>[1];
const invalid: Outcome = { ok: false, code: 'DAEMON_INVALID_MESSAGE' };

export class AppDaemon {
  private readonly host: AppHostSupervisor;
  private readonly spool: string;
  private accepting = false;
  private hostErrorCode?: HostStartupErrorCode;
  private readonly active = new Map<
    string,
    { request: Command | Query; work: Promise<Outcome> }
  >();
  private readonly busyBackups = new Set<string>();
  private readonly work = new Set<Promise<Outcome>>();
  private readonly recovery: RemoteRecovery;
  readonly updates: DaemonUpdates;
  private writes = 0;
  private maintenanceWrite = false;
  private tools?: ReturnType<typeof probeBackupTools>;
  private readonly shutdown = new AbortController();
  private readonly artifacts: ArtifactDownloads;

  constructor(
    private readonly settings: Settings,
    private readonly identity: NodeIdentity,
  ) {
    this.updates = new DaemonUpdates(
      settings,
      identity,
      async () =>
        !this.accepting ||
        !!this.writes ||
        this.maintenanceWrite ||
        this.recovery.busy ||
        (await this.pendingResults()).length > 0,
    );
    this.artifacts = new ArtifactDownloads(settings, identity);
    this.spool = path.join(settings.home, 'operations');
    const root = settings.directory;
    const entrypoint = path.join(
      import.meta.dirname,
      'host-child' + path.extname(import.meta.filename),
    );
    if (!existsSync(entrypoint))
      throw new Error('Missing Daemon Host entrypoint');
    this.host = AppHostSupervisor.create({
      entrypoint,
      mode: 'managed',
      // Direct IPC is also essential in source mode. The tsx CLI intermediary can survive a killed Daemon.
      driver: 'node',
      prestart: false,
      shutdownTimeoutMs: hostShutdownTimeoutMs,
      // Keep the normal startup window after waiting for the previous child to release the volume.
      startTimeoutMs: hostShutdownTimeoutMs + 30_000,
      host: settings.report.host,
      port: settings.report.port ?? undefined,
      configPath: path.join(root, 'host.yml'),
      appRevisionsDir: path.join(root, 'revisions'),
      appVolumesDir: path.join(root, 'volumes'),
      childOutputDir: path.join(root, 'output'),
      env: {
        allow: ['PATH', 'LANG', 'TZ', 'NODE_ENV', 'NODE_EXTRA_CA_CERTS'],
        ...(entrypoint.endsWith('.ts')
          ? {
              set: {
                NODE_OPTIONS: [
                  process.env.NODE_OPTIONS,
                  '--import=' +
                    pathToFileURL(createRequire(import.meta.url).resolve('tsx'))
                      .href,
                ]
                  .filter(Boolean)
                  .join(' '),
              },
            }
          : {}),
      },
    });
    this.recovery = new RemoteRecovery(
      settings.home,
      identity.nodeId,
      this.host,
    );
  }

  async start(): Promise<void> {
    const { directory: root, artifactRoot, report } = this.settings;
    await this.recovery.open();
    await this.updates.open();
    await mkdir(root, { recursive: true, mode: 0o700 });
    await mkdir(this.spool, { recursive: true, mode: 0o700 });
    await writeFile(
      path.join(root, 'host.yml'),
      stringify({
        host: {
          mode: 'managed',
          logging: { file: { directory: path.join(root, 'logs') } },
          server: { host: report.host, port: report.port ?? 0 },
          artifact: {
            driver: 'fs',
            location: artifactRoot,
            visibility: 'private',
          },
          appRevisionsDir: path.join(root, 'revisions'),
          appVolumesDir: path.join(root, 'volumes'),
          controlDir: path.join(root, 'control'),
          idleTtlMs: 0,
        },
      }),
      { mode: 0o600 },
    );
    try {
      await this.host.ensureStarted();
      this.accepting = true;
    } catch (error) {
      this.hostErrorCode =
        (error as NodeJS.ErrnoException | null)?.code === 'EADDRINUSE'
          ? 'HOST_PORT_IN_USE'
          : 'HOST_START_FAILED';
      console.error(this.hostErrorCode, error);
    }
  }

  async stop(): Promise<void> {
    this.accepting = false;
    this.updates.stop();
    this.shutdown.abort();
    await Promise.allSettled([this.artifacts.stop(), ...this.work]);
    await this.host.shutdown();
  }

  onReady(report: () => void): () => void {
    return this.host.onReady(report);
  }

  status(): {
    hostReady: boolean;
    port: number | null;
    hostErrorCode?: HostStartupErrorCode;
  } {
    return {
      hostReady: !!this.host.getReadyManagementClient(),
      port: this.host.getInfo().port ?? this.settings.report.port,
      ...(this.host.getReadyManagementClient()
        ? {}
        : this.hostErrorCode ||
            this.recovery.journal.receipt?.errorCode === 'HOST_START_FAILED'
          ? {
              hostErrorCode:
                this.hostErrorCode ?? ('HOST_START_FAILED' as const),
            }
          : {}),
    };
  }

  hello(): DaemonMessage {
    return { type: 'hello', protocolVersion, serverId: this.identity.serverId };
  }

  async handle(
    message: unknown,
    send: (message: DaemonMessage) => void,
    connected: () => boolean = () => true,
  ): Promise<void> {
    const parsed = mainMessageSchema.safeParse(message);
    if (!parsed.success) throw new Error('DAEMON_INVALID_MESSAGE');
    const value = parsed.data;
    switch (value.type) {
      case 'welcome': {
        if (
          !supportsProtocolVersion(value.protocolVersion, this.identity.nodeId)
        )
          throw new Error('DAEMON_PROTOCOL_MISMATCH');
        if (value.nodeId !== this.identity.nodeId)
          throw new Error('DAEMON_INVALID_MESSAGE');
        this.tools = probeBackupTools();
        const { port, ...health } = this.status();
        send({
          type: 'report',
          revision: 1,
          ...health,
          config: { ...this.settings.report, port },
        });
        for (const result of await this.pendingResults()) send(result);
        break;
      }
      case 'ack':
        await this.acknowledge(value.operationId);
        break;
      case 'command': {
        const outcome = await this.execute(
          value.command,
          (entry) => {
            try {
              send({
                type: 'progress',
                requestId: value.requestId,
                entry: z
                  .record(z.string(), z.json())
                  .parse(JSON.parse(JSON.stringify(entry))),
              });
            } catch {
              // Progress is best effort. Host records the terminal result independently.
            }
          },
          connected,
        );
        if (
          !outcome.ok &&
          (outcome.code === 'HOST_RESULTS_PENDING' ||
            outcome.code === 'DAEMON_UPDATE_BUSY')
        ) {
          // Re-offer any result whose original ACK was lost, even on an otherwise healthy socket.
          for (const result of await this.pendingResults()) send(result);
        }
        send({ type: 'response', requestId: value.requestId, outcome });
        break;
      }
      case 'query':
        send({
          type: 'response',
          requestId: value.requestId,
          outcome: await this.execute(value.query),
        });
        break;
    }
  }

  async execute(
    message: Command | Query,
    onLog?: OnLog,
    connected: () => boolean = () => true,
  ): Promise<Outcome> {
    const command = commandSchema.safeParse(message);
    const query = command.success ? undefined : querySchema.safeParse(message);
    const value = command.data ?? query?.data;
    if (!value) return invalid;
    if (value.method === 'updateDaemon') return this.updates.start('manual');
    if (command.success && this.updates.updating)
      return { ok: false, code: 'DAEMON_UPDATING' };
    if (value.method === 'getRecycleState')
      return { ok: true, value: z.json().parse(this.recovery.journal) };
    if (
      value.method === 'recycleHost' &&
      !this.host.getReadyManagementClient()
    ) {
      const pending = this.recovery.journal.receipt;
      const input = value.input;
      // Only resume an already authorized replacement. ensureStarted never stops a live child.
      if (
        !connected() ||
        this.maintenanceWrite ||
        !pending ||
        pending.operationId !== input.operationId ||
        pending.nodeId !== input.nodeId ||
        pending.hostId !== input.hostId ||
        pending.sequence !== input.sequence ||
        pending.policyRevision !== input.policyRevision ||
        pending.restore
      )
        return { ok: false, code: 'DAEMON_HOST_UNAVAILABLE' };
      this.maintenanceWrite = true;
      try {
        await this.host.ensureStarted();
        this.accepting = true;
        this.hostErrorCode = undefined;
        return { ok: true, value: z.json().parse(this.recovery.journal) };
      } catch {
        return { ok: false, code: 'HOST_START_FAILED' };
      } finally {
        this.maintenanceWrite = false;
      }
    }
    if (!this.accepting) return { ok: false, code: 'DAEMON_HOST_UNAVAILABLE' };
    const mutation = command.success && value.method !== 'prepareArtifact';
    if (
      value.method === 'restoreDeploymentSet' &&
      this.recovery.journal.policy?.enabled
    )
      return { ok: false, code: 'HOST_RECOVERY_STALE' };
    const maintenance =
      value.method === 'setRecyclePolicy' ||
      value.method === 'recycleHost' ||
      value.method === 'recoverHost' ||
      value.method === 'confirmRecovery';
    // An overlapping retransmission can arrive before the first journal write becomes visible.
    if (value.method === 'recycleHost' && this.maintenanceWrite)
      return { ok: false, code: 'HOST_RECOVERY_IN_PROGRESS' };
    if (
      mutation &&
      (maintenance ? this.writes : this.maintenanceWrite || this.recovery.busy)
    )
      return { ok: false, code: 'HOST_RECOVERY_BUSY' };
    const operationId =
      value.method === 'applyDeployment' ||
      value.method === 'createBackup' ||
      value.method === 'restoreBackup'
        ? value.input.operationId
        : undefined;
    if (
      'input' in value &&
      'scope' in value.input &&
      typeof value.input.scope !== 'string' &&
      value.input.scope.id !== `dpl.${this.identity.nodeId}`
    )
      return invalid;
    const existing = operationId && this.active.get(operationId);
    if (existing)
      return JSON.stringify(existing.request) === JSON.stringify(value)
        ? existing.work
        : invalid;
    // Transfers run outside the Host's per-App lock. Exclude concurrent replacement, use and deletion.
    const backupId =
      value.method === 'transferBackup'
        ? value.input.record.backupId
        : value.method === 'deleteBackup' || value.method === 'restoreBackup'
          ? value.input.backupId
          : value.method === 'createBackup'
            ? value.input.operationId
            : undefined;
    if (backupId && this.busyBackups.has(backupId))
      return { ok: false, code: 'BACKUP_IN_USE' };
    if (backupId) this.busyBackups.add(backupId);
    if (mutation) this.writes++;
    if (maintenance) this.maintenanceWrite = true;
    const work = this.dispatch(value, onLog, connected);
    if (operationId) this.active.set(operationId, { request: value, work });
    this.work.add(work);
    try {
      return await work;
    } finally {
      if (operationId) this.active.delete(operationId);
      if (backupId) this.busyBackups.delete(backupId);
      if (mutation) this.writes--;
      if (maintenance) this.maintenanceWrite = false;
      this.work.delete(work);
    }
  }

  async pendingResults(): Promise<Result[]> {
    const entries = await readdir(this.spool);
    const results: Result[] = [];
    for (const file of entries) {
      if (
        !z.uuid().safeParse(file.slice(0, -5)).success ||
        !file.endsWith('.json')
      )
        continue;
      try {
        const stored: unknown = JSON.parse(
          await readFile(path.join(this.spool, file), 'utf8'),
        );
        const result = resultSchema.safeParse(stored);
        if (result.success && file === `${result.data.operationId}.json`)
          results.push(result.data);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
    return results;
  }

  async acknowledge(operationId: string): Promise<void> {
    if (!z.uuid().safeParse(operationId).success)
      throw new Error('DAEMON_INVALID_MESSAGE');
    await rm(path.join(this.spool, `${operationId}.json`), { force: true });
  }

  private async dispatch(
    message: Exclude<
      Command | Query,
      { method: 'getRecycleState' | 'updateDaemon' }
    >,
    onLog: OnLog,
    connected: () => boolean,
  ): Promise<Outcome> {
    const client = this.host.getReadyManagementClient();
    if (!client) return { ok: false, code: 'DAEMON_HOST_UNAVAILABLE' };
    const scopeId = `dpl.${this.identity.nodeId}`;
    const checkScope = (scope: string): void => {
      if (scope !== scopeId)
        throw Object.assign(new Error('Wrong deployment scope.'), {
          code: 'DAEMON_INVALID_MESSAGE',
        });
    };
    const validate = (
      input: Extract<Command, { method: 'applyDeployment' }>['input'],
    ): void => {
      checkScope(input.scope.id);
      if (
        input.artifact.appId !== input.appId ||
        input.id !== input.appId ||
        input.artifact.key !== `archives/${input.artifact.checksum}.tar.gz`
      )
        throw Object.assign(new Error('Invalid deployment artifact.'), {
          code: 'DAEMON_INVALID_MESSAGE',
        });
    };
    const owned = async (appId: string): Promise<boolean> => {
      const status = await client.getStatus({ appIds: [appId] });
      return status.deployments.some(
        (item) => item.appId === appId && item.scopeId === scopeId,
      );
    };
    const run = async (): Promise<unknown> => {
      switch (message.method) {
        case 'recycleHost':
          if ((await this.pendingResults()).length)
            throw Object.assign(new Error('Pending results'), {
              code: 'HOST_RESULTS_PENDING',
            });
          return this.recovery.execute(message, connected);
        case 'recoverHost':
        case 'confirmRecovery':
        case 'setRecyclePolicy':
          return this.recovery.execute(message, connected);
        case 'prepareArtifact':
          return this.artifacts.prepare(
            message.input,
            (state) =>
              onLog?.({
                artifactDownload: state,
                level: 'info',
                time: new Date().toISOString(),
                msg: {
                  downloading: 'Downloading the deployment archive.',
                  reused: 'Waiting for an archive already being prepared.',
                  cached: 'Using the verified cached archive.',
                }[state],
              }),
            500,
          );
        case 'describeHost': {
          const description = await client.describeHost();
          const features: string[] = [...daemonFeatures];
          if (client.removeDeploymentKeepingBackups)
            features.push('backupRetention');
          return {
            ...description,
            daemonFeatures:
              client.prepareRotation &&
              supportsRotation(
                await client.getStatus({ scope: scopeId, appIds: [] }),
              )
                ? [...features, 'recycle']
                : features,
            backends: description.backends.filter(
              (item) => item.name === 'in-process',
            ),
          };
        }
        case 'setCapacityPolicy':
          if (!client.setCapacityPolicy)
            throw Object.assign(
              new Error('Host capacity policy is unavailable'),
              {
                code: 'HOST_CAPACITY_POLICY_UNSUPPORTED',
              },
            );
          return client.setCapacityPolicy(message.input);
        case 'checkDatabase':
          return checkDatabaseReachable(message.input, {
            allowLoopback: message.input.allowLoopback,
          });
        case 'checkScope':
          checkScope(message.input.id);
          return client.checkScope(message.input);
        case 'getStatus': {
          checkScope(message.input.scope);
          const status = await client.getStatus(message.input);
          return {
            ...status,
            backupTools: await (this.tools ??= probeBackupTools()),
            ...(client.prepareRotation && supportsRotation(status)
              ? { recovery: this.recovery.journal }
              : {}),
          };
        }
        case 'getOperation': {
          checkScope(message.input.scope.id);
          const { operationId, scope } = message.input;
          const operation = await client.getOperation(operationId, { scope });
          if (operation) return operation;
          const active = this.active.get(operationId);
          if (!active) return null;
          await active.work;
          return client.getOperation(operationId, { scope });
        }
        case 'deploymentProgress':
          checkScope(message.input.scope.id);
          return client.deploymentProgress(
            message.input.operationId,
            message.input.appId,
            { scope: message.input.scope },
          );
        case 'cancelDeployment':
          checkScope(message.input.scope.id);
          return client.cancelDeployment(
            message.input.operationId,
            message.input.appId,
            {
              scope: message.input.scope,
              queuedOnly: message.input.queuedOnly,
            },
          );
        case 'transferBackup':
        case 'createBackup':
        case 'restoreBackup': {
          checkScope(message.input.scope.id);
          const appId =
            message.method === 'transferBackup'
              ? message.input.record.appId
              : message.input.appId;
          if (!(await owned(appId)))
            throw Object.assign(new Error('App is unavailable.'), {
              code: 'HOST_APP_NOT_FOUND',
            });
          if (message.method === 'transferBackup') {
            await transferBackup(
              this.settings,
              this.identity,
              message.input,
              this.shutdown.signal,
            );
            return null;
          }
          if (message.method === 'createBackup') {
            const { appId: app, ...options } = message.input;
            return client.createBackup!(app, options);
          }
          const {
            scope,
            operationId,
            deployment,
            backupId,
            sha256,
            filesOnly,
          } = message.input;
          validate(deployment);
          const result = await client.restoreBackup!(appId, {
            scope,
            operationId,
            deployment,
            backupId,
            sha256,
            ...(filesOnly ? { filesOnly } : {}),
          });
          return {
            ...result,
            status: {
              ...result.status,
              deployments: result.status.deployments.filter(
                (item) => item.appId === appId,
              ),
            },
          };
        }
        case 'stopDeployment':
        case 'restartApp': {
          const { appId, scope } = message.input;
          checkScope(scope.id);
          if (!(await owned(appId)))
            throw Object.assign(new Error('Unknown deployment.'), {
              code: 'HOST_APP_NOT_FOUND',
            });
          if (message.method === 'stopDeployment')
            await client.stopDeployment(appId);
          else await client.restartApp(appId, { reason: message.input.reason });
          return client.getStatus({ scope: scopeId, appIds: [appId] });
        }
        case 'startDeployment':
        case 'applyDeployment': {
          const input = message.input;
          validate(input);
          const status =
            message.method === 'startDeployment'
              ? await client.startDeployment(input)
              : await client.applyDeployment(input, onLog);
          return {
            ...status,
            deployments: status.deployments.filter(
              (app) => app.appId === input.appId,
            ),
          };
        }
        case 'restoreDeploymentSet':
          checkScope(message.input.scope.id);
          for (const deployment of message.input.deployments)
            validate(deployment);
          return client.restoreDeploymentSet(message.input);
        case 'readAppLogs':
          checkScope(message.input.scope.id);
          if (!(await owned(message.input.appId)))
            throw Object.assign(new Error('App is unavailable.'), {
              code: 'HOST_APP_NOT_FOUND',
            });
          return client.readAppLogs(message.input.appId, message.input.query);
        case 'publishAppConfig': {
          const { appId, scope, content, revision, mode } = message.input;
          checkScope(scope.id);
          if (!(await owned(appId)))
            throw Object.assign(new Error('App is unavailable.'), {
              code: 'HOST_APP_NOT_FOUND',
            });
          return client.publishAppConfig(appId, content, { revision, mode });
        }
        case 'getAppConfigStatus':
          checkScope(message.input.scope.id);
          if (!(await owned(message.input.appId)))
            throw Object.assign(new Error('App is unavailable.'), {
              code: 'HOST_APP_NOT_FOUND',
            });
          return client.getAppConfigStatus(message.input.appId);
        // Both operations must work after the deployment is gone (retry or backup expiry).
        // The Host checks ownership in the supplied scope even without a running App.
        case 'deleteBackup': {
          const { appId, scope, backupId } = message.input;
          checkScope(scope.id);
          return client.deleteBackup!(appId, backupId, { scope });
        }
        case 'removeDeploymentKeepingBackups': {
          const { appId, scope } = message.input;
          checkScope(scope.id);
          if (!client.removeDeploymentKeepingBackups)
            throw Object.assign(new Error('Cannot retain backups.'), {
              code: 'BACKUP_RETENTION_UNSUPPORTED',
            });
          await client.removeDeploymentKeepingBackups(appId, { scope });
          return client.getStatus({ scope: scopeId });
        }
        case 'removeDeployment': {
          const { appId, scope, purgeData } = message.input;
          checkScope(scope.id);
          const status = await client.getStatus({ appIds: [appId] });
          const app = status.deployments.find((item) => item.appId === appId);
          if (!app) return status;
          if (app.scopeId !== scopeId)
            throw Object.assign(new Error('App belongs to another scope.'), {
              code: 'APP_OWNED_BY_OTHER_SCOPE',
            });
          await client.removeDeployment(appId, {
            purgeData: purgeData ?? false,
          });
          return client.getStatus({ scope: scopeId });
        }
        case 'claimVolume':
          await claimAppVolume(
            client,
            scopeId,
            path.join(this.settings.directory, 'volumes'),
            message.input.appId,
            message.input.claim,
          );
          return null;
        case 'releaseVolume':
          return {
            purged: await releaseAppVolume(
              client,
              scopeId,
              path.join(this.settings.directory, 'volumes'),
              message.input.appId,
              message.input.claim,
            ),
          };
      }
    };
    let outcome: Outcome;
    try {
      outcome = {
        ok: true,
        value: z.json().parse(JSON.parse(JSON.stringify(await run()))),
      };
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      outcome = {
        ok: false,
        code:
          typeof code === 'string' && /^[A-Z][A-Z0-9_]{0,79}$/.test(code)
            ? code
            : 'DAEMON_COMMAND_FAILED',
      };
    }
    if (
      message.method === 'applyDeployment' ||
      message.method === 'createBackup' ||
      message.method === 'restoreBackup'
    ) {
      const { operationId, scope } = message.input;
      const operation = await client
        .getOperation(operationId, { scope })
        .catch(() => null);
      if (
        operation &&
        operation.appId === message.input.appId &&
        ['succeeded', 'failed', 'cancelled'].includes(operation.state)
      ) {
        const result: Result = {
          type: 'result',
          operationId,
          outcome: {
            ok: true,
            value: {
              state: operation.state,
              errorCode: operation.errorCode ?? null,
            },
          },
        };
        try {
          await writePrivateJson(
            path.join(this.spool, `${operationId}.json`),
            result,
          );
        } catch {
          // Main can still reconcile from App Host's durable operation log.
          return { ok: false, code: 'DAEMON_RESULT_STORE_UNAVAILABLE' };
        }
      }
    }
    return outcome;
  }
}
