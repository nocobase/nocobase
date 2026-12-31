import { realpath } from 'node:fs/promises';
import { resolveDefaultAppConfigFile } from '../config/index.js';
import { createHash } from 'node:crypto';
import { relative, resolve, sep } from 'node:path';
import { BackupError } from '@nocobase/backup';
import type {
  BackupConnection,
  BackupDisk,
  BackupReader,
  BackupTarget,
  FileReference,
  MigrationFingerprint,
} from '@nocobase/backup';
import { loadMigrations } from '@nocobase/db';
import type { ConnectionConfig } from '@nocobase/db';
import {
  createDriveManager,
  DriveBackupConflictError,
  withDriveBackup,
} from '@nocobase/drive';
import { jobsPersistencePaths } from '@nocobase/jobs';
import { queuePersistencePaths } from '@nocobase/queue';
import type { Application } from '../application/index.js';
import { resolveConnections } from '../database/manager.js';
import {
  defaultConnectionName,
  planAppDatabaseTasks,
} from '../database/plan.js';
import type {
  AppDatabaseConfig,
  AppDatabaseMigrationConfig,
} from '../database/types.js';
import { resolveAppDriveConfig } from '../drive/config.js';
import { driveDriversToken } from '../drive/token.js';
import type { AppJobsConfig } from '../jobs/config.js';
import type { AppLoggingConfig } from '../logging/config.js';
import type { AppQueueConfig } from '../queue/config.js';
import { createSecretsService } from '../secrets/service.js';
import type { AppSessionConfigInput } from '../session/config.js';
import { readAppPackage } from '../support/app-package.js';
import type { AppBackupConfig, AppBackupFileReference } from './config.js';
import { withStoppedApplication } from './guard.js';
import { enterRunningApplication } from './runtime-guard.js';

function text(config: object, key: string): string | undefined {
  const value: unknown = Reflect.get(config, key);
  return typeof value === 'string' ? value : undefined;
}

function connectionConfig(
  name: string,
  source: ConnectionConfig,
  tenant: boolean,
  migration: AppDatabaseMigrationConfig | undefined,
  refs: readonly AppBackupFileReference[],
  preference: NonNullable<AppBackupConfig['connections']>[string] | undefined,
): BackupConnection {
  const schemaInput: unknown = Reflect.get(source, 'schema');
  const configuredSchema =
    source.dialect === 'postgres' || source.dialect === 'kingbase'
      ? typeof schemaInput === 'string'
        ? schemaInput
        : Array.isArray(schemaInput) && typeof schemaInput[0] === 'string'
          ? schemaInput[0]
          : 'public'
      : undefined;
  const schema =
    source.dialect === 'kingbase'
      ? configuredSchema?.trim() || 'public'
      : configuredSchema;
  const common = {
    name,
    schemaManagement: source.schemaManagement ?? 'managed',
    async readMigrations(
      reader: BackupReader,
    ): Promise<MigrationFingerprint[]> {
      const table = {
        name: migration?.tableName ?? '__nocobase_migrations',
        schema,
      };
      if (!(await reader.hasTable(table))) return [];
      const records: { id: number; migration: MigrationFingerprint }[] = [];
      for await (const row of reader.readRows(table, [
        'id',
        'package_name',
        'name',
        'checksum',
      ])) {
        if (
          typeof row.package_name !== 'string' ||
          typeof row.name !== 'string' ||
          typeof row.checksum !== 'string'
        ) {
          throw new BackupError(
            'BACKUP_MIGRATION_HISTORY_INVALID',
            'The snapshot contains invalid migration history.',
            { connection: name },
          );
        }
        records.push({
          id: Number(row.id),
          migration: {
            packageName: row.package_name,
            name: row.name,
            checksum: row.checksum,
          },
        });
      }
      return records
        .sort((a, b) => a.id - b.id)
        .map((record) => record.migration);
    },
    async readMigrationCatalog(): Promise<MigrationFingerprint[]> {
      if (!migration) return [];
      const migrations = await loadMigrations({
        sources: migration.sources ?? [],
        extensions: migration.extensions,
      });
      return migrations.flatMap(
        ({ packageName, name, checksum, legacyChecksum }) => [
          { packageName, name, checksum },
          ...(legacyChecksum
            ? [{ packageName, name, checksum: legacyChecksum }]
            : []),
        ],
      );
    },
    async *readFileReferences(
      reader: BackupReader,
    ): AsyncGenerator<FileReference> {
      for (const table of await reader.findTables(['disk', 'key'])) {
        yield* readReferences(reader, table, 'key', { diskColumn: 'disk' });
      }
      for (const ref of refs) {
        const table = { name: ref.table, schema: ref.schema ?? schema };
        if (await reader.hasTable(table))
          yield* readReferences(reader, table, ref.keyColumn, ref);
      }
    },
  };

  if (source.dialect === 'sqlite') {
    const filename = text(source, 'filename');
    if (filename) return { ...common, dialect: 'sqlite', filename };
  }
  if (
    source.dialect === 'postgres' ||
    source.dialect === 'kingbase' ||
    source.dialect === 'mysql'
  ) {
    const database = text(source, 'database');
    const username = text(source, 'username');
    if (database && username) {
      const ssl: unknown = Reflect.get(source, 'ssl');
      const standardTls =
        typeof ssl === 'object' &&
        ssl !== null &&
        Reflect.get(ssl, 'rejectUnauthorized') === false
          ? 'require'
          : 'verify-full';
      if (
        typeof ssl === 'object' &&
        ssl !== null &&
        !preference?.tls &&
        Object.keys(ssl).some((key) => key !== 'rejectUnauthorized')
      ) {
        throw new BackupError(
          'BACKUP_TLS_CONFIG_REQUIRED',
          'Set backup connection TLS options for the database client.',
          { connection: name },
        );
      }
      const port: unknown = Reflect.get(source, 'port');
      const server = {
        ...common,
        database,
        username,
        host: text(source, 'host'),
        port: typeof port === 'number' ? port : undefined,
        password: text(source, 'password'),
        tls: preference?.tls ?? (ssl ? { mode: standardTls } : undefined),
      };
      if (source.dialect === 'kingbase')
        return { ...server, dialect: 'kingbase', schema };
      if (source.dialect === 'postgres')
        return {
          ...server,
          dialect: 'postgres',
          ...(tenant ? { schema } : {}),
        };
      const retrieval = source.driverOptions?.allowPublicKeyRetrieval;
      return {
        ...server,
        dialect: 'mysql',
        socketPath: text(source, 'socketPath'),
        allowPublicKeyRetrieval: retrieval === true || retrieval === 'true',
      };
    }
    throw new BackupError(
      'BACKUP_INVALID_TARGET',
      'The database connection requires a database and username.',
      { connection: name },
    );
  }
  throw new BackupError(
    'BACKUP_DIALECT_UNSUPPORTED',
    'The connection uses an unsupported backup dialect.',
    { connection: name, dialect: source.dialect },
  );
}

async function* readReferences(
  reader: BackupReader,
  table: { name: string; schema?: string },
  keyColumn: string,
  source: { disk?: string; diskColumn?: string; keyPrefix?: string },
): AsyncGenerator<FileReference> {
  const columns = source.diskColumn
    ? [keyColumn, source.diskColumn]
    : [keyColumn];
  for await (const row of reader.readRows(table, columns)) {
    const key = row[keyColumn];
    const disk =
      source.disk ?? (source.diskColumn ? row[source.diskColumn] : undefined);
    if (typeof key === 'string' && key && typeof disk === 'string' && disk)
      yield {
        key: source.keyPrefix
          ? source.keyPrefix.replace(/\/+$/, '') + '/' + key
          : key,
        disk,
      };
  }
}

function contains(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return (
    !rel ||
    (rel !== '..' &&
      !rel.startsWith('..' + sep) &&
      resolve(parent, rel) === child)
  );
}

export async function resolveAppBackupTarget(
  app: Application,
  options: { filesOnly?: boolean; tenant?: boolean } = {},
): Promise<BackupTarget> {
  const backup = app.config.get<AppBackupConfig>('backup') ?? {};
  const manifest = await readAppPackage(app.paths.root());
  if (!manifest.version)
    throw new BackupError(
      'BACKUP_APP_VERSION_MISSING',
      'The application package manifest must declare its version.',
    );
  const database = app.config.get<AppDatabaseConfig>('database');
  const connections: BackupConnection[] = [];
  const databasePaths: string[] = [];
  if (options.filesOnly) {
    // With no connections the backup library cannot infer which files on a Drive disk belong to SQLite.
    for (const config of Object.values(database?.connections ?? {})) {
      if (config.dialect !== 'sqlite') continue;
      const file = text(config, 'database') ?? text(config, 'filename');
      if (!file || file === ':memory:') continue;
      for (const suffix of ['', '-wal', '-shm', '-journal'])
        databasePaths.push(app.paths.storage(file + suffix));
    }
  } else if (database && database.default !== 'none') {
    const plan = planAppDatabaseTasks(database, ['migrations'], {
      all: true,
      paths: app.paths,
      contributions: app.databaseTaskContributions,
    });
    const phases = new Map(plan.map((task) => [task.connection, task.config]));
    const resolved = resolveConnections(
      database.connections,
      app.paths,
      database.drivers,
      database.metadataStore,
      database,
    );
    for (const [name, config] of Object.entries(resolved)) {
      connections.push(
        connectionConfig(
          name,
          config,
          options.tenant === true && name === defaultConnectionName(database),
          phases.get(name),
          (backup.fileReferences ?? []).filter(
            (ref) =>
              (ref.connection ?? defaultConnectionName(database)) === name,
          ),
          backup.connections?.[name]?.tls?.caFile
            ? {
                ...backup.connections[name],
                tls: {
                  ...backup.connections[name].tls,
                  caFile: resolve(
                    app.paths.deploymentRootDir,
                    backup.connections[name].tls.caFile,
                  ),
                },
              }
            : backup.connections?.[name],
        ),
      );
    }
  }
  const drive = resolveAppDriveConfig(app.config, app.paths);
  const manager =
    drive &&
    createDriveManager(drive, {
      drivers: app.container.has(driveDriversToken)
        ? app.container.resolve(driveDriversToken)
        : undefined,
    });
  const disks: BackupDisk[] = [];
  const driveDisks = drive?.disks ?? {};
  const diskOptions = new Map(Object.entries(backup.disks ?? {}));
  for (const [name, options] of diskOptions) {
    if (!Object.hasOwn(driveDisks, name)) {
      throw new BackupError(
        'BACKUP_INVALID_TARGET',
        'Backup disk configuration names an unknown Drive disk.',
        { disk: name },
      );
    }
    const definition = driveDisks[name];
    if (typeof definition === 'function' || definition.driver !== 'fs') {
      throw new BackupError(
        'BACKUP_INVALID_TARGET',
        'Backup disk exclusions require a declarative filesystem disk.',
        { disk: name },
      );
    }
    if (
      options?.excludePaths !== undefined &&
      (!Array.isArray(options.excludePaths) ||
        options.excludePaths.some((path) => typeof path !== 'string'))
    ) {
      throw new BackupError(
        'BACKUP_INVALID_TARGET',
        'Backup disk excludePaths must be an array of strings.',
        { disk: name },
      );
    }
  }
  for (const [name, definition] of Object.entries(driveDisks)) {
    if (typeof definition === 'function') {
      throw new BackupError(
        'BACKUP_DISK_METADATA_REQUIRED',
        `Drive disk "${name}" needs a declarative configuration so backup can identify and isolate its storage.`,
        { disk: name },
      );
    }
    if (definition.driver === 'fs') {
      const root = await realpath(definition.location).catch(
        (error: unknown) => {
          if (
            !(error instanceof Error) ||
            !('code' in error) ||
            error.code !== 'ENOENT'
          )
            throw error;
          return resolve(definition.location);
        },
      );
      disks.push({
        name,
        driver: 'fs',
        root,
        excludePaths: diskOptions.get(name)?.excludePaths,
      });
    } else if (definition.driver === 's3' || definition.driver === 'oss') {
      disks.push({
        name,
        driver: definition.driver,
        bucket: definition.bucket,
      });
    } else {
      // The archive can refer to buckets only.
      throw new BackupError(
        'BACKUP_DISK_METADATA_REQUIRED',
        `Drive disk "${name}" uses a driver of a plugin, whose storage a backup cannot identify yet.`,
        { disk: name },
      );
    }
  }
  const roots = disks.flatMap((disk) =>
    disk.driver === 'fs' ? [{ name: disk.name, root: disk.root }] : [],
  );
  const secrets =
    app.config.get<Parameters<typeof createSecretsService>[0]>('secrets') ?? {};
  const keys = secrets.keys?.length
    ? createSecretsService(secrets).keyring('nocobase/backup/fingerprint')
    : [];
  const logger = app.config.get<AppLoggingConfig>('logging');
  const session = app.config.get<AppSessionConfigInput>('session');
  const runtimePaths = [
    ...jobsPersistencePaths(app.config.get<AppJobsConfig>('jobs'), {
      appName: app.appName,
      storagePath: app.paths.storage('jobs'),
    }),
    ...queuePersistencePaths(app.config.get<AppQueueConfig>('queue'), {
      appName: app.appName,
      storagePath: app.paths.storage('queue'),
    }),
    ...Object.values(session?.stores ?? {}).flatMap((store) =>
      store.driver === 'fs' ? [resolve(store.base)] : [],
    ),
  ];
  const configurationRoots = new Set([
    app.paths.deploymentRootDir,
    app.paths.rootDir,
    app.paths.configDir,
  ]);
  const configs = [...configurationRoots].flatMap((root) =>
    [
      '.env',
      '.env.local',
      '.env.production',
      '.env.production.local',
      '.env.development',
      '.env.development.local',
      'config.yml',
      'config.yaml',
      'config.json',
      'config.toml',
      ...(app.nodeEnv
        ? [`.env.${app.nodeEnv}`, `.env.${app.nodeEnv}.local`]
        : []),
    ].map((file) => resolve(root, file)),
  );
  return {
    appName: app.appName,
    appVersion: manifest.version,
    connections,
    disks,
    keyFingerprints: keys.map(({ version, value }) => ({
      version: String(version),
      fingerprint: createHash('sha256').update(value).digest('hex'),
    })),
    skipPaths: [
      ...databasePaths,
      ...configs,
      app.configurationFile
        ? app.paths.root(app.configurationFile)
        : resolveDefaultAppConfigFile(app.paths),
      ...[
        'jobs',
        'queue',
        'sessions',
        'logs',
        'deployment/hosts',
        '.dev-server.lock',
      ].map((name) => app.paths.storage(name)),
      ...runtimePaths,
      ...(logger?.file?.directory ? [resolve(logger.file.directory)] : []),
      ...(app.runtimeLogging?.file?.directory
        ? [resolve(app.runtimeLogging.file.directory)]
        : []),
    ],
    tools:
      backup.tools &&
      Object.fromEntries(
        Object.entries(backup.tools).map(([tool, executable]) => [
          tool,
          typeof executable === 'string' && /[\\/]/.test(executable)
            ? resolve(app.paths.deploymentRootDir, executable)
            : executable,
        ]),
      ),
    async remoteFileExists({ disk, key }) {
      if (manager && drive && Object.hasOwn(drive.disks, disk))
        return manager.use(disk).exists(key);
    },
    withStoppedApp: (operation) =>
      withStoppedApplication(app, connections, operation),
    async withDeferredDeletes(selected, operation, findCapturedDisk) {
      const release = await enterRunningApplication(app.paths);
      try {
        const protectedRoots = roots.filter(({ name }) =>
          selected.includes(name),
        );
        return await withDriveBackup(
          roots
            .filter(({ root }) =>
              protectedRoots.some(
                (entry) =>
                  contains(entry.root, root) || contains(root, entry.root),
              ),
            )
            .map(({ root }) => root),
          operation,
          (file) => findCapturedDisk(file) !== undefined,
        );
      } catch (error) {
        if (error instanceof DriveBackupConflictError)
          throw new BackupError('BACKUP_FILE_CHANGED', error.message, {
            disks: [
              ...new Set(
                error.files
                  .map(findCapturedDisk)
                  .filter((name) => name !== undefined),
              ),
            ].sort(),
          });
        throw error;
      } finally {
        release();
      }
    },
  };
}
