/**
 * Backups of an App's databases and files on a managed Host, taken and restored by the App's own `backup` commands
 * (`capabilities`, `create`, `verify`, `inspect`, `restore`) wherever the App runs: in-process Apps through a child process of the
 * Host, external services through their backend (`ServiceBackend.commandRunner`). The App's release does the work, so
 * the archive matches its schema and the Host never reads its databases itself.
 *
 * Archives live where their runner keeps them (`<appVolumesDir>/<appId>/backups/` for in-process Apps), outside the
 * App's storage so that a backup never contains the previous ones; the Host records each one beside its record in
 * `<appVolumesDir>/<appId>/backups/<backupId>.json`. A control plane never reads either directly: it keeps the
 * `HostBackup` it is answered, restores by ID and deletes by ID.
 */
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { yamlParser } from '@nocobase/config/parsers/yaml';
import type { AppRuntimeRegistry } from '../app-registry.ts';
import type { AppDefinition } from '../app-types.ts';
import {
  isServiceBackend,
  type AppCommandRunner,
  type BackupArchiveLocation,
} from '../service-backend.ts';
import { InProcessCommandRunner } from './app-command.ts';
import type { ManagedReconciler } from './managed-reconciler.ts';
import { assertOperationId } from './operation-log.ts';
import type { OperationCheckpoint } from './scopes.ts';
import { HostManagementError } from './errors.ts';
import type {
  HostBackup,
  HostBackupOptions,
  HostDeploymentSpec,
  HostRestoreResult,
  HostStatus,
} from './types.ts';

const APP_ID = /^[a-zA-Z0-9_-]+$/;
/** oclif's answer for a command an older release does not have. */
const MISSING_COMMAND = /command \S*backup\S* not found/i;

export interface HostBackupsOptions {
  readonly reconciler: ManagedReconciler;
  readonly registry: AppRuntimeRegistry;
  /** `<appVolumesDir>`: where in-process archives and every backup record live. */
  readonly volumesDir: string;
  readonly now?: () => number;
}

/** The step after which a restore is not repeated (`OperationCheckpoint`). */
const RESTORED = 'restored';

/** What the Host keeps of a backup: the answer, and where a service backend wrote its archive. */
interface BackupRecord extends HostBackup {
  readonly location?: BackupArchiveLocation;
}

export class HostBackups {
  /** Backups and restores of one App run one at a time. */
  private readonly locks = new Map<string, Promise<unknown>>();
  private readonly now: () => number;

  constructor(private readonly options: HostBackupsOptions) {
    this.now = options.now ?? Date.now;
  }

  /**
   * Backs the App up as it runs now (or, `offline`, requires it stopped): `backup create`, then `backup verify`
   * against the App and `backup inspect`, whose manifest the answer carries. A failed step leaves no archive.
   */
  create(
    appId: string,
    backupId: string,
    options: Pick<HostBackupOptions, 'offline' | 'filesOnly'> = {},
  ): Promise<HostBackup> {
    assertAppId(appId);
    assertOperationId(backupId);
    return this.locked(appId, async () => {
      const spec = this.options.reconciler.specOf(appId);
      if (!spec)
        throw new HostManagementError(
          `App "${appId}" is not deployed on this Host`,
          'APP_NOT_FOUND',
        );
      // The configuration the App runs with now, as a copy with its revision: one published since it was deployed
      // is backed up as is, and one published while the backup runs changes neither.
      const prepared = await this.options.reconciler.backupDefinition(spec);
      try {
        return await this.createWith(appId, backupId, spec, prepared, options);
      } finally {
        await prepared.dispose();
      }
    });
  }

  private async createWith(
    appId: string,
    backupId: string,
    spec: HostDeploymentSpec,
    prepared: {
      readonly definition: AppDefinition;
      readonly configRevision?: string;
      readonly configSha256?: string;
    },
    options: Pick<HostBackupOptions, 'offline' | 'filesOnly'>,
  ): Promise<HostBackup> {
    const { configRevision, configSha256 } = prepared;
    const runner = await checkedBackupRunner(this.options, prepared.definition);
    const name = archiveName(backupId);
    const archive = `${runner.backupsDir}/${name}`;
    // A repeat after an interrupted run starts over: the archive left behind is not known to be verified.
    await rm(this.recordPath(appId, backupId), { force: true });
    await runner.removeBackupFile(name);
    try {
      const created = (await runCommand(runner, [
        'backup',
        'create',
        '--output',
        archive,
        ...(options.offline ? ['--offline'] : []),
        ...(options.filesOnly ? ['--files-only'] : []),
        '--json',
      ])) as { size?: unknown; sha256?: unknown };
      if (
        typeof created?.sha256 !== 'string' ||
        typeof created.size !== 'number'
      )
        throw new HostManagementError(
          'backup create did not report the archive it wrote',
          'BACKUP_FAILED',
        );
      await runCommand(runner, [
        'backup',
        'verify',
        archive,
        '--sha256',
        created.sha256,
        ...(options.filesOnly ? ['--files-only'] : []),
        '--json',
      ]);
      const manifest = (await runCommand(runner, [
        'backup',
        'inspect',
        archive,
        '--json',
      ])) as Record<string, unknown>;
      const backup: HostBackup = {
        backupId,
        appId,
        createdAt: new Date(this.now()).toISOString(),
        size: created.size,
        sha256: created.sha256,
        ...(options.filesOnly ? { filesOnly: true } : {}),
        complete: isComplete(manifest, options.filesOnly),
        manifest,
        version: spec.artifact?.version ?? null,
        artifact: releaseOf(runner, spec),
        ...(configRevision !== undefined ? { configRevision } : {}),
        ...(configSha256 !== undefined ? { configSha256 } : {}),
      };
      await this.writeRecord({ ...backup, location: runner.location });
      return backup;
    } catch (error) {
      await runner.removeBackupFile(name).catch(() => undefined);
      throw error;
    }
  }

  /**
   * Restores a backup: checks that it is complete, that the deployment runs the release it was taken with, and that
   * its archive verifies with that release, all while the App still runs; then stops the App, runs `backup restore`
   * with the deployment's release, configuration and environment, and deploys it. A refused restore leaves the App as
   * it was; a failed one leaves it stopped with the command's report in the error.
   *
   * Once the data is back the step is recorded (`checkpoint`), so a retry after the Host stopped only deploys the App
   * again and never puts the backup over what the App wrote after it came back.
   */
  restore(
    appId: string,
    options: {
      readonly backupId: string;
      readonly sha256?: string;
      readonly filesOnly?: boolean;
      readonly deployment: HostDeploymentSpec;
      /** The restore operation's ID, which names the copy of its configuration a retry deploys. */
      readonly operationId?: string;
      readonly checkpoint?: OperationCheckpoint;
      /** Deploys the App once its data is restored. */
      readonly deploy: (spec: HostDeploymentSpec) => Promise<HostStatus>;
    },
  ): Promise<HostRestoreResult> {
    assertAppId(appId);
    assertOperationId(options.backupId);
    if (!options.deployment || options.deployment.appId !== appId)
      throw new Error(
        `The deployment to restore must be one of App "${appId}"`,
      );
    if (options.operationId !== undefined)
      assertOperationId(options.operationId);
    return this.locked(appId, async () => {
      const previous = options.checkpoint?.previous;
      const copy = options.operationId
        ? this.restoreConfigPath(appId, options.operationId)
        : undefined;
      try {
        let deployment: HostDeploymentSpec;
        let restore: Record<string, unknown>;
        if (previous?.name === RESTORED) {
          // A retry only deploys the App, with the configuration the first run checked and restored the data with.
          const result = previous.result as {
            restore?: Record<string, unknown>;
            config?: { sha256: string; revision: string };
          } | null;
          restore = result?.restore ?? {};
          if (result?.config)
            deployment = await this.checkedDeployment(
              options.deployment,
              result.config,
              copy,
            );
          else if (
            options.deployment.config &&
            options.deployment.config.content === undefined
          )
            // A checkpoint written before the configuration was recorded (or without a copy): the file the deployment
            // names may no longer hold what the data was restored with, and nothing tells, so the App is not started.
            throw new HostManagementError(
              `The configuration this restore was checked with was not recorded; the App is not started with the file the deployment names`,
              'RESTORE_CONFIG_MISSING',
            );
          else deployment = options.deployment;
        } else {
          // The configuration is read once and checked against the backup, then carried inline and kept as a copy:
          // the check, the restore command, the App started afterwards and a retry all use these same bytes, also
          // when the deployment names a file that changes meanwhile or the backup is deleted.
          const backup = await this.read(appId, options.backupId);
          const pinned = await this.pinnedDeployment(
            backup,
            options.deployment,
          );
          deployment = pinned.deployment;
          restore = await this.restoreData(appId, {
            ...options,
            deployment,
            ...(copy ? { copy } : {}),
            ...(pinned.mismatch ? { mismatch: pinned.mismatch } : {}),
          });
        }
        const status = await options.deploy(deployment);
        const deployed = status.deployments.find(
          (deployment) => deployment.appId === appId,
        );
        if (!deployed || deployed.observedState === 'failed')
          throw new HostManagementError(
            `The backup was restored, but App "${appId}" did not start: ${deployed?.error ?? 'the Host did not report it'}`,
            'RESTORE_START_FAILED',
            { restore, deployment: deployed ?? null },
          );
        return { restore, status };
      } finally {
        // Kept only when the Host stops meanwhile, for the retry of the operation it leaves interrupted.
        if (copy) await rm(copy, { force: true });
      }
    });
  }

  /** Where a restore keeps the configuration it checked, for a retry: `<volumes>/<app>/restores/<operation>.yml`. */
  private restoreConfigPath(appId: string, operationId: string): string {
    return path.join(
      this.options.volumesDir,
      appId,
      'restores',
      `${operationId}.yml`,
    );
  }

  /**
   * The deployment a retry deploys: the configuration the first run checked, from its copy, which must still hold
   * what was checked. Refused before the App starts when the copy is missing or holds something else.
   */
  private async checkedDeployment(
    deployment: HostDeploymentSpec,
    checked: { readonly sha256: string; readonly revision: string },
    copy: string | undefined,
  ): Promise<HostDeploymentSpec> {
    const content = copy
      ? await readFile(copy, 'utf8').catch(() => null)
      : null;
    if (content === null)
      throw new HostManagementError(
        `The configuration this restore was checked with is no longer on this Host; the App is not started with another`,
        'RESTORE_CONFIG_MISSING',
        { revision: checked.revision },
      );
    if (configDigest(content) !== checked.sha256)
      throw new HostManagementError(
        `The configuration this restore was checked with has changed on this Host; the App is not started with it`,
        'BACKUP_CONFIG_MISMATCH',
        { revision: checked.revision },
      );
    return {
      ...deployment,
      config: { provider: 'file', content, revision: checked.revision },
    };
  }

  /**
   * The deployment a restore runs with: its configuration, inline or in the file it names, read once and carried inline
   * from then on, with `mismatch` when the backup records other configuration (`configSha256`; another revision of the
   * same is accepted).
   */
  private async pinnedDeployment(
    backup: HostBackup | null,
    deployment: HostDeploymentSpec,
  ): Promise<{
    readonly deployment: HostDeploymentSpec;
    readonly mismatch?: HostManagementError;
  }> {
    const revision = deployment.config
      ? (deployment.config.revision ?? deployment.id)
      : undefined;
    const content =
      revision === undefined
        ? undefined
        : await this.options.reconciler.deploymentConfigContent(deployment);
    if (content === undefined || revision === undefined)
      return backup?.configSha256 === undefined
        ? { deployment }
        : { deployment, mismatch: configMismatch(backup, revision) };
    if (backup?.configSha256 === undefined)
      return {
        deployment: {
          ...deployment,
          config: { provider: 'file', content, revision },
        },
      };
    return {
      deployment: {
        ...deployment,
        config: { provider: 'file', content, revision },
      },
      ...(configDigest(content) !== backup.configSha256
        ? { mismatch: configMismatch(backup, revision) }
        : {}),
    };
  }

  private async restoreData(
    appId: string,
    options: {
      readonly backupId: string;
      readonly sha256?: string;
      readonly filesOnly?: boolean;
      readonly deployment: HostDeploymentSpec;
      readonly checkpoint?: OperationCheckpoint;
      /** The deployment carries other configuration than the backup's: refused once the other checks passed. */
      readonly mismatch?: HostManagementError;
      /** Where to keep the checked configuration for a retry. */
      readonly copy?: string;
    },
  ): Promise<Record<string, unknown>> {
    const backup = await this.read(appId, options.backupId);
    if (!backup)
      throw new HostManagementError(
        `App "${appId}" has no backup "${options.backupId}" on this Host`,
        'BACKUP_NOT_FOUND',
      );
    // A files-only archive has no databases to restore. A complete one may restore only its files, leaving the
    // databases the App uses as they are, such as an external database that kept running after the backup.
    if (backup.filesOnly && !options.filesOnly)
      throw new HostManagementError(
        `Backup "${backup.backupId}" was created without databases; restore it with filesOnly`,
        'BACKUP_INCOMPLETE',
      );
    if (!backup.complete)
      throw new HostManagementError(
        `Backup "${backup.backupId}" does not restore everything by itself (${describeGaps(backup.manifest)}); it cannot be restored automatically`,
        'BACKUP_INCOMPLETE',
        { limitations: backup.manifest.limitations ?? [] },
      );
    // Checked with the deployment's configuration in a file of its own: refused, the App keeps running as it was,
    // with the configuration it runs with now.
    const preflight = await this.options.reconciler.preflightDefinition(
      options.deployment,
    );
    const sha256 = options.sha256 ?? backup.sha256;
    try {
      const runner = await checkedBackupRunner(
        this.options,
        preflight.definition,
      );
      const target = releaseOf(runner, options.deployment);
      if (backup.artifact !== null && target !== backup.artifact)
        throw new HostManagementError(
          `Backup "${backup.backupId}" was taken with release ${backup.version ?? '?'} (${backup.artifact}); restore it with the deployment of that release, not ${options.deployment.artifact?.version ?? '?'} (${target ?? 'none'})`,
          'BACKUP_ARTIFACT_MISMATCH',
          { backup: backup.artifact, deployment: target },
        );
      // The archive is missing, damaged or not this release's.
      await runCommand(runner, [
        'backup',
        'verify',
        `${runner.backupsDir}/${archiveName(backup.backupId)}`,
        '--sha256',
        sha256,
        // Verified as it was created: a complete archive is checked against the App's databases too.
        ...(backup.filesOnly ? ['--files-only'] : []),
        '--json',
      ]);
    } finally {
      await preflight.dispose();
    }
    const deploymentRevision = options.deployment.config
      ? (options.deployment.config.revision ?? options.deployment.id)
      : undefined;
    // Refused while the App still runs.
    if (options.mismatch) throw options.mismatch;
    const content = options.deployment.config?.content;
    const checked =
      content !== undefined
        ? {
            sha256: configDigest(content),
            revision:
              options.deployment.config!.revision ?? options.deployment.id,
          }
        : undefined;
    if (checked && options.copy) await writePrivate(options.copy, content!);
    await this.options.reconciler.stopForRestore(appId);
    // The command, and the deployment after it, run with the file written here: checked again, as it is what counts.
    const prepared = await this.options.reconciler.restoreDefinition(
      options.deployment,
    );
    if (prepared.configSha256 !== (checked?.sha256 ?? prepared.configSha256))
      throw configMismatch(backup, deploymentRevision);
    const runner = await runnerFor(this.options, prepared.definition);
    const restore = (await runCommand(runner, [
      'backup',
      'restore',
      `${runner.backupsDir}/${archiveName(backup.backupId)}`,
      '--sha256',
      sha256,
      ...(options.filesOnly ? ['--files-only'] : []),
      '--json',
    ])) as Record<string, unknown>;
    // The checkpoint names the configuration the data was restored with (its digest, never its content), which a
    // retry deploys from the copy.
    await options.checkpoint?.save(RESTORED, {
      restore,
      ...(checked && options.copy ? { config: checked } : {}),
    });
    return restore;
  }

  /**
   * Removes a backup's archive, then its record; false when there was none. The archive is found where it was
   * written, also once its App was removed with its data kept; when it cannot be removed the record stays, so the
   * delete can be asked again.
   */
  delete(appId: string, backupId: string): Promise<boolean> {
    assertAppId(appId);
    assertOperationId(backupId);
    return this.locked(appId, async () => {
      const record = await this.readRecord(appId, backupId);
      if (!record) return false;
      const name = archiveName(backupId);
      if (record.location) {
        const location = record.location;
        const backend = this.options.registry
          .listBackends()
          .find(
            (candidate) =>
              isServiceBackend(candidate) &&
              candidate.name === location.backend,
          );
        if (
          !backend ||
          !isServiceBackend(backend) ||
          !backend.removeBackupArchive
        )
          throw new HostManagementError(
            `The "${location.backend}" backend that keeps backup "${backupId}" is not available on this Host`,
            'BACKEND_UNAVAILABLE',
          );
        await backend.removeBackupArchive(location, appId, name);
      } else await rm(path.join(this.backupsDir(appId), name), { force: true });
      await rm(this.recordPath(appId, backupId), { force: true });
      return true;
    });
  }

  /** The recorded backup, or null. */
  async read(appId: string, backupId: string): Promise<HostBackup | null> {
    const record = await this.readRecord(appId, backupId);
    if (!record) return null;
    const { location: _location, ...backup } = record;
    return backup;
  }

  private async readRecord(
    appId: string,
    backupId: string,
  ): Promise<BackupRecord | null> {
    try {
      const value = JSON.parse(
        await readFile(this.recordPath(appId, backupId), 'utf8'),
      ) as BackupRecord;
      return value?.backupId === backupId && value.appId === appId
        ? value
        : null;
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------------------------------------------------------

  private backupsDir(appId: string): string {
    return path.join(this.options.volumesDir, appId, 'backups');
  }

  private recordPath(appId: string, backupId: string): string {
    return path.join(this.backupsDir(appId), `${backupId}.json`);
  }

  private async writeRecord(backup: BackupRecord): Promise<void> {
    const target = this.recordPath(backup.appId, backup.backupId);
    await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, `${JSON.stringify(backup)}\n`, {
        mode: 0o600,
      });
      await rename(temporary, target);
    } finally {
      await rm(temporary, { force: true });
    }
  }

  private async locked<T>(appId: string, work: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(appId) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(work);
    const settled = run.catch(() => undefined);
    this.locks.set(appId, settled);
    try {
      return await run;
    } finally {
      if (this.locks.get(appId) === settled) this.locks.delete(appId);
    }
  }
}

type RunnerOptions = Pick<HostBackupsOptions, 'registry' | 'volumesDir'>;

async function runnerFor(
  { registry, volumesDir }: RunnerOptions,
  definition: AppDefinition,
): Promise<AppCommandRunner> {
  if (definition.backend === 'in-process')
    return new InProcessCommandRunner(
      definition,
      path.join(volumesDir, definition.id, 'backups'),
    );
  const backend = registry.backendOf(definition);
  if (!backend || !isServiceBackend(backend) || !backend.commandRunner)
    throw new HostManagementError(
      `The "${definition.backend}" backend of App "${definition.id}" cannot back Apps up`,
      'BACKUP_UNSUPPORTED',
    );
  return await backend.commandRunner(definition);
}

// The deployment can supply the database in its environment or its configuration file.
// A published configuration or the release chosen for a restore can differ from the running App.
type SchemaDialect = 'postgres' | 'kingbase';

export async function schemaDialects(
  definition: AppDefinition,
  content?: string,
): Promise<Set<SchemaDialect>> {
  const required = new Set<SchemaDialect>();
  const add = (dialect?: string) => {
    if (dialect === 'postgres' || dialect === 'kingbase') required.add(dialect);
  };
  add(definition.env?.DB_DIALECT);
  if (!definition.configPath && content === undefined) return required;
  try {
    const bytes =
      content === undefined
        ? await readFile(definition.configPath!)
        : Buffer.from(content);
    if (!bytes.toString('utf8').trim()) return required;
    const { database } = yamlParser().parse(bytes) as {
      database?: { connections?: Record<string, { dialect?: string }> };
    };
    for (const connection of Object.values(database?.connections ?? {}))
      add(connection?.dialect);
    return required;
  } catch (error) {
    // A deployment may name an optional file that has not been created yet.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return required;
    // A parser error can quote the configuration, including secrets.
    throw new HostManagementError(
      'Cannot read the application configuration to determine the database type.',
      'BACKUP_CONFIG_INVALID',
    );
  }
}

async function checkedBackupRunner(
  options: RunnerOptions,
  definition: AppDefinition,
): Promise<AppCommandRunner> {
  const dialects = await schemaDialects(definition);
  return dialects.size
    ? schemaBackupRunner(options, definition, dialects)
    : runnerFor(options, definition);
}

/** Always ask the release that will perform the operation. Never forward its output on failure. */
export async function schemaBackupRunner(
  options: RunnerOptions,
  definition: AppDefinition,
  dialects: ReadonlySet<SchemaDialect>,
): Promise<AppCommandRunner> {
  // Backend and image preparation failures have their own diagnostics.
  const runner = await runnerFor(options, definition);
  let missing: SchemaDialect | undefined = dialects.has('kingbase')
    ? 'kingbase'
    : 'postgres';
  try {
    const { exitCode, stdout } = await runner.run([
      'backup',
      'capabilities',
      '--json',
    ]);
    // A partial answer or a stray JSON log line must not authorize a destructive operation.
    const answer = JSON.parse(stdout) as {
      schemaVersion?: unknown;
      ok?: unknown;
      status?: unknown;
      command?: unknown;
      result?: Partial<
        Record<
          SchemaDialect,
          { schemaBackup?: unknown; schemaRestore?: unknown }
        >
      >;
    };
    if (
      exitCode === 0 &&
      answer?.schemaVersion === 1 &&
      answer.ok === true &&
      answer.status === 'success' &&
      answer.command === 'backup capabilities'
    ) {
      missing = [...dialects].find((dialect) => {
        const support = answer.result?.[dialect];
        return support?.schemaBackup !== true || support.schemaRestore !== true;
      });
      if (!missing) return runner;
    }
  } catch {
    // Older releases may lack the command or the CLI itself.
  }
  const kingbase = missing === 'kingbase';
  throw new HostManagementError(
    `This application release could not confirm ${kingbase ? 'KingbaseES' : 'PostgreSQL'} schema-scoped backup and restore support. Update @nocobase/app-cli, @nocobase/app-server and @nocobase/backup and rebuild the release.`,
    kingbase
      ? 'KINGBASE_SCHEMA_BACKUP_REQUIRED'
      : 'POSTGRES_SCHEMA_BACKUP_REQUIRED',
  );
}

/**
 * A files-only archive may refer to remote disks, but it must still cover every local disk.
 */
export function isComplete(
  manifest: Record<string, unknown>,
  filesOnly: boolean = false,
): boolean {
  const connections = manifest.connections;
  const disks = manifest.disks;
  const limitations = manifest.limitations;
  return (
    Array.isArray(connections) &&
    Array.isArray(disks) &&
    Array.isArray(limitations) &&
    limitations.length === 0 &&
    connections.every(
      (connection) =>
        (connection as { mode?: unknown })?.mode ===
        (filesOnly ? 'excluded' : 'dump'),
    ) &&
    disks.every((disk: { mode?: unknown; driver?: unknown } | null) => {
      return (
        disk?.mode === 'files' ||
        (filesOnly &&
          disk?.mode === 'reference' &&
          (disk.driver === 's3' || disk.driver === 'oss'))
      );
    })
  );
}

/**
 * Runs one command with `--json` and answers its result; a failure becomes a `HostManagementError` with the
 * command's code and details, and a release without the command fails with `BACKUP_COMMAND_UNAVAILABLE`.
 */
async function runCommand(
  runner: AppCommandRunner,
  args: readonly string[],
): Promise<unknown> {
  const output = await runner.run(args);
  const envelope = parseEnvelope(output.stdout);
  const command = args.slice(0, 2).join(' ');
  if (envelope?.ok === true && output.exitCode === 0)
    return envelope.result ?? null;
  const unavailable = (): HostManagementError =>
    new HostManagementError(
      `The App's release has no "${command}" command; deploy a release built with an @nocobase/app-cli that has the backup commands`,
      'BACKUP_COMMAND_UNAVAILABLE',
    );
  if (envelope?.ok === false && envelope.error) {
    const { code, message, details } = envelope.error;
    if (code === 'INVALID_USAGE' && MISSING_COMMAND.test(message ?? ''))
      throw unavailable();
    throw new HostManagementError(
      message || `${command} failed`,
      typeof code === 'string' && code ? code : 'BACKUP_FAILED',
      details,
    );
  }
  if (MISSING_COMMAND.test(`${output.stdout}\n${output.stderr}`))
    throw unavailable();
  const tail = (output.stderr || output.stdout).trim().slice(-2000);
  throw new HostManagementError(
    `${command} exited with code ${output.exitCode}${tail ? `: ${tail}` : ''}`,
    'BACKUP_FAILED',
  );
}

interface Envelope {
  readonly ok?: unknown;
  readonly result?: unknown;
  readonly error?: {
    readonly code?: string;
    readonly message?: string;
    readonly details?: unknown;
  };
}

/** The `--json` document a command printed: its whole output, or the last line that is one. */
function parseEnvelope(stdout: string): Envelope | null {
  const text = stdout.trim();
  const candidates = [text, ...text.split('\n').reverse()];
  for (const candidate of candidates) {
    if (!candidate.trim().startsWith('{')) continue;
    try {
      const value = JSON.parse(candidate) as Envelope;
      if (value && typeof value === 'object' && typeof value.ok === 'boolean')
        return value;
    } catch {
      // Not the document.
    }
  }
  return null;
}

/**
 * The release a command runs: what its backend chose (the image digest for this platform), or the spec's archive
 * checksum.
 */
function releaseOf(
  runner: AppCommandRunner,
  spec: HostDeploymentSpec,
): string | null {
  return runner.release ?? spec.artifact?.checksum ?? null;
}

/** What an incomplete manifest leaves out, for the error that refuses it. */
function describeGaps(manifest: Record<string, unknown>): string {
  const limitations = Array.isArray(manifest.limitations)
    ? manifest.limitations.filter((item) => typeof item === 'string')
    : [];
  return limitations.length
    ? limitations.join('; ')
    : 'a database or disk is not in the archive';
}

function archiveName(backupId: string): string {
  return `${backupId}.tar.gz`;
}

function assertAppId(appId: string): void {
  if (typeof appId !== 'string' || !APP_ID.test(appId))
    throw new Error('Invalid app ID');
}

/** The backup's databases were read with the configuration it records; restored with other, they would not match. */
function configMismatch(
  backup: HostBackup,
  deployment: string | undefined,
): HostManagementError {
  return new HostManagementError(
    `Backup "${backup.backupId}" was taken with configuration revision ${backup.configRevision ?? '?'}; restore it with the deployment of that configuration`,
    'BACKUP_CONFIG_MISMATCH',
    { backup: backup.configRevision ?? null, deployment: deployment ?? null },
  );
}

function configDigest(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

/** Writes a file only its owner reads, whole: beside the target first, then renamed over it. */
async function writePrivate(target: string, content: string): Promise<void> {
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  const temporary = `${target}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, content, { mode: 0o600 });
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}
