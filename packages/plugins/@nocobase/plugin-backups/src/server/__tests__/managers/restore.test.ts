/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import * as cp from 'child_process';
import archiver from 'archiver';
import path from 'path';
import { storagePathJoin } from '@nocobase/utils';
import { BACKUP_EXTENSION, getDBVersion, RESTORE_TASKS_CACHE_NAME, SETTINGS } from '../../utils';
import * as database from '../../adapters/database';
import { getApp } from '..';
import fs from 'fs';
import { MockServer, sleep } from '@nocobase/test/server';
import { BackupManager, BackupSettings } from '../../managers/backup';
import { RestoreManager } from '../../managers/restore';
import backupCliResource from '../../resourcers/backup-cli';
import backupsResource from '../../resourcers/backups';
import { EventEmitter } from 'events';
import { Readable, Writable } from 'stream';

let mockRestoreClientVersion: string | undefined = 'pg_restore (PostgreSQL) 16.1';

let mockDumpVersion: string;
let mockServerVersion: string;

let mockExecImplementation = (command, _options, callback) => {
  callback(null, 'done');
};

let mockSpawnImplementation = (_command?: string, _args?: string[]) => {
  const stdout = Readable.from(['mocked database backup']);
  const stderr = Readable.from([]);
  const stdin = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });
  const childProcess = new EventEmitter() as any;
  childProcess.stdout = stdout;
  childProcess.stderr = stderr;
  childProcess.stdin = stdin;
  setImmediate(() => {
    childProcess.emit('exit', 0);
    childProcess.emit('close', 0);
  });
  return childProcess;
};

vi.mock('child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof cp>();
  return {
    ...actual,
    execSync: vi.fn(),
    spawnSync: vi.fn().mockReturnValue({ status: 0, stdout: 'PostgreSQL 16.1', stderr: '' }),
    exec: vi
      .fn()
      .mockImplementation((command, options, callback) => mockExecImplementation(command, options, callback)),
    spawn: vi.fn().mockImplementation((command, args, options) => mockSpawnImplementation(command, args, options)),
  };
});

const backupFilesFolder = storagePathJoin('backups', 'main');
const schemaMismatchBackupFilePath = path.join(backupFilesFolder, `backup_schema_mismatch.${BACKUP_EXTENSION}`);
const createdBackupFilePaths = new Set<string>();

async function createBackupArchive(filePath: string, metadata: Record<string, any>) {
  createdBackupFilePaths.add(filePath);
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(filePath);
    const archive = archiver('zip', {
      zlib: { level: 9 },
    });

    output.on('close', resolve);
    output.on('error', reject);
    archive.on('error', reject);
    archive.pipe(output);
    archive.append('mocked database backup', { name: 'data' });
    archive.append(JSON.stringify(metadata, null, 2), { name: '_metadata.json' });
    archive.finalize().catch(reject);
  });
}

function createBackupFile(caseName: string) {
  const backupFileBaseName = `backup_${caseName}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const backupFilePath = path.join(backupFilesFolder, `${backupFileBaseName}.${BACKUP_EXTENSION}`);
  createdBackupFilePaths.add(backupFilePath);
  return {
    backupFileBaseName,
    backupFilePath,
  };
}

describe('RestoreManager', () => {
  let app: MockServer;
  const defaultBackupSettings: BackupSettings = {
    scheduled: false,
    cron: '',
    encryptionPassword: '',
    enableFilesBackup: false,
    keep: 10,
  };

  beforeEach(async () => {
    app = await getApp();
    await fs.promises.mkdir(backupFilesFolder, { recursive: true });
    await fs.promises.unlink(schemaMismatchBackupFilePath).catch(() => {});

    mockExecImplementation = (command, _options, callback) => {
      if (command.includes('-f')) {
        // mock the command to create a backup file
        const cmds = command.split(' ');
        const fIndex = cmds.indexOf('-f');
        const fileName = cmds[fIndex + 1];
        if (fileName) {
          fs.writeFileSync(fileName, 'mocked database backup');
        }
      }
      if (command.includes('psql') || command.includes('mysql') || command.includes('pg_restore')) {
        // simulate restore side effect: clear the encryption password
        app.db
          .getRepository(SETTINGS)
          .update({
            values: { encryptionPassword: '' },
            filter: { id: 1 },
          })
          .catch(() => {});
      }
      callback(null, 'done');
    };

    mockDumpVersion = 'pg_dump (PostgreSQL) 18.1';
    mockServerVersion = '18.6 (Homebrew)';
    mockRestoreClientVersion = 'pg_restore (PostgreSQL) 16.1';
    mockSpawnImplementation = (command, args) => {
      const isVersionRequest = args?.includes('--version');
      const isServerVersionQuery = command === 'psql' && args.includes('SHOW server_version');
      if (
        !isVersionRequest &&
        !isServerVersionQuery &&
        ['psql', 'pg_restore', 'ksql', 'sys_restore', 'mysql'].some((restoreCommand) =>
          String(command).includes(restoreCommand),
        )
      ) {
        // simulate restore side effect: clear the encryption password
        app.db
          .getRepository(SETTINGS)
          .update({
            values: { encryptionPassword: '' },
            filter: { id: 1 },
          })
          .catch(() => {});
      }
      const version = command === 'pg_dump' ? mockDumpVersion : mockRestoreClientVersion;
      const output = isServerVersionQuery ? mockServerVersion : 'mocked database backup';
      const stdout = Readable.from([isVersionRequest ? version ?? '' : output]);
      const stderr = Readable.from([]);
      const stdin = new Writable({
        write(_chunk, _encoding, callback) {
          callback();
        },
      });
      const childProcess = new EventEmitter() as any;
      childProcess.stdout = stdout;
      childProcess.stderr = stderr;
      childProcess.stdin = stdin;
      setImmediate(() => {
        const exitCode = isVersionRequest && version === undefined ? 1 : 0;
        childProcess.emit('exit', exitCode);
        childProcess.emit('close', exitCode);
      });
      return childProcess;
    };
  });

  afterEach(async () => {
    await app.destroy();
    for (const backupFilePath of createdBackupFilePaths) {
      await fs.promises.unlink(backupFilePath).catch(() => {});
    }
    createdBackupFilePaths.clear();
  });

  afterAll(async () => {
    fs.promises.unlink(schemaMismatchBackupFilePath).catch(() => {});
  });

  function createMetadata(database: Record<string, any> = {}) {
    return {
      enableFilesBackup: false,
      version: app.getPackageVersion(),
      database: {
        dialect: 'postgres',
        underscored: false,
        tablePrefix: '',
        schema: 'source_schema',
        version: 'PostgreSQL 16.1',
        backupClientVersion: 'pg_dump (PostgreSQL) 16.1',
        ...database,
      },
      plugins: [],
    };
  }

  async function createMetadataCompatibleWithCurrentDb(database: Record<string, any> = {}) {
    const version = await getDBVersion(app.db);
    return createMetadata({
      version,
      ...database,
    });
  }

  function createCtx(requestBody: Record<string, any> = {}) {
    return {
      app,
      logger: app.logger,
      i18n: app.i18n,
      request: {
        body: requestBody,
      },
    };
  }

  function createStatusCache() {
    return {
      set: vi.fn().mockResolvedValue(undefined),
    };
  }

  function createResourceApp(statusCache: ReturnType<typeof createStatusCache>) {
    return {
      name: 'main',
      db: {
        options: {
          dialect: 'sqlite',
          storage: ':memory:',
        },
      },
      cacheManager: {
        getCache: vi.fn().mockReturnValue(statusCache),
      },
    };
  }

  describe.each(['restore', 'restoreCLI'] as const)('%s client version check', (entryPoint) => {
    const archiveVersionCheck = ['pg_restore', ['--version']];
    const expectedVersionChecks =
      entryPoint === 'restore'
        ? [
            ['pg_dump', ['--version']],
            ['psql', expect.arrayContaining(['-c', 'SHOW server_version'])],
            archiveVersionCheck,
          ]
        : [archiveVersionCheck];

    function createPostgresRestoreManager() {
      return new RestoreManager(createCtx(), {
        dialect: 'postgres',
        username: 'test',
        password: 'test',
        database: 'test',
        host: 'localhost',
        port: 5432,
        schema: 'source_schema',
      });
    }

    function restore(manager: RestoreManager, filePath: string, tolerentMode: boolean) {
      return entryPoint === 'restore'
        ? manager.restore(filePath, 'client-version-task', undefined, tolerentMode)
        : manager.restoreCLI(filePath, undefined, tolerentMode);
    }

    it.each([false, true])(
      'rejects a newer dump before any restore side effects (tolerentMode=%s)',
      async (tolerentMode) => {
        const { backupFilePath } = createBackupFile('newer-client');
        await createBackupArchive(backupFilePath, createMetadata({ version: undefined }));
        mockRestoreClientVersion = 'pg_restore (PostgreSQL) 14.12 (Ubuntu 14.12-1)';
        const emitSpy = vi.spyOn(app, 'emitAsync');
        const upgradeSpy = vi.spyOn(app, 'upgrade');
        const runCommandSpy = vi.spyOn(app, 'runCommandThrowError');
        const spawnMock = vi.mocked(cp.spawn);
        spawnMock.mockClear();
        await app.db
          .getRepository(SETTINGS)
          .update({ values: { encryptionPassword: 'keep-original' }, filter: { id: 1 } });

        await expect(restore(createPostgresRestoreManager(), backupFilePath, tolerentMode)).rejects.toThrow(
          /pg_dump 16.*newer than pg_restore 14/,
        );

        expect(spawnMock.mock.calls.map(([command, args]) => [command, args])).toEqual(expectedVersionChecks);
        expect(emitSpy).not.toHaveBeenCalledWith('beforeStop');
        expect(emitSpy).not.toHaveBeenCalledWith('afterStop');
        expect(upgradeSpy).not.toHaveBeenCalled();
        expect(runCommandSpy).not.toHaveBeenCalled();
        expect((await app.db.getRepository(SETTINGS).findOne()).encryptionPassword).toBe('keep-original');
      },
    );

    it.each([
      { backup: undefined, restore: 'pg_restore (PostgreSQL) 16.1' },
      { backup: '', restore: 'pg_restore (PostgreSQL) 16.1' },
      { backup: 'unknown 16', restore: 'pg_restore (PostgreSQL) 16.1' },
      { backup: 16, restore: 'pg_restore (PostgreSQL) 16.1' },
      { backup: 'pg_dump (PostgreSQL) 16.1', restore: undefined },
      { backup: 'pg_dump (PostgreSQL) 16.1', restore: 'unknown 16' },
    ])('rejects unverifiable versions: $backup / $restore', async ({ backup, restore: restoreVersion }) => {
      const { backupFilePath } = createBackupFile('unknown-client');
      await createBackupArchive(backupFilePath, createMetadata({ backupClientVersion: backup }));
      mockRestoreClientVersion = restoreVersion;
      const spawnMock = vi.mocked(cp.spawn);
      spawnMock.mockClear();

      await expect(restore(createPostgresRestoreManager(), backupFilePath, true)).rejects.toThrow(
        /Cannot verify PostgreSQL backup compatibility/,
      );

      expect(spawnMock.mock.calls.map(([command, args]) => [command, args])).toEqual(expectedVersionChecks);
    });

    it.each([
      ['pg_dump (PostgreSQL) 14.12', 'pg_restore (PostgreSQL) 16.1'],
      ['pg_dump (PostgreSQL) 16.10 (Debian 16.10-1)\n', 'pg_restore (PostgreSQL) 16.1\r\n'],
      ['pg_dump (PostgreSQL) 9.6.24', 'pg_restore (PostgreSQL) 16.1'],
    ])('allows compatible major versions: %s / %s', async (backupVersion, restoreVersion) => {
      const { backupFilePath } = createBackupFile('compatible-client');
      await createBackupArchive(backupFilePath, createMetadata({ backupClientVersion: backupVersion }));
      mockRestoreClientVersion = restoreVersion;
      mockServerVersion = '17.12';
      vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
      const spawnMock = vi.mocked(cp.spawn);
      spawnMock.mockClear();

      await restore(createPostgresRestoreManager(), backupFilePath, true);

      await vi.waitFor(() => {
        expect(
          spawnMock.mock.calls.some(
            ([command, args]) => command === 'pg_restore' && Array.isArray(args) && args.includes('--clean'),
          ),
        ).toBe(true);
      });
      if (entryPoint === 'restore') {
        await vi.waitFor(() => expect(app.runCommandThrowError).toHaveBeenCalledWith('upgrade'));
      } else {
        expect(spawnMock.mock.calls.some(([command]) => command === 'pg_dump')).toBe(false);
      }
    });
  });

  it.each([
    ['pg_dump (PostgreSQL) 17.12', '18.6', /local pg_dump 17 cannot back up PostgreSQL 18/],
    ['unknown', '18.6', /Cannot verify the local pg_dump/],
    ['pg_dump (PostgreSQL) 18.1', '', /Cannot verify the local pg_dump/],
  ] as const)('rejects an upload before extraction (%s, %s)', async (dumpVersion, serverVersion, error) => {
    const { backupFileBaseName, backupFilePath } = createBackupFile('local-dump-version');
    await createBackupArchive(backupFilePath, createMetadata());
    mockDumpVersion = dumpVersion;
    mockServerVersion = serverVersion;
    const manager = new RestoreManager(createCtx(), {
      dialect: 'postgres',
      host: 'target-host',
      port: 5432,
      username: 'test',
      database: 'target-db',
      schema: 'source_schema',
    });
    const spawn = vi.mocked(cp.spawn);
    spawn.mockClear();
    const emit = vi.spyOn(app, 'emitAsync');
    const runCommand = vi.spyOn(app, 'runCommandThrowError');

    await expect(
      manager.restoreFromUpload({ path: backupFilePath } as Express.Multer.File, 'task', undefined, true),
    ).rejects.toThrow(error);

    expect(fs.existsSync(storagePathJoin('tmp', 'backups', app.name, backupFileBaseName))).toBe(false);
    expect(spawn.mock.calls.map(([command, args]) => [command, args])).toEqual([
      ['pg_dump', ['--version']],
      ['psql', expect.arrayContaining(['-h', 'target-host', '-d', 'target-db', '-c', 'SHOW server_version'])],
    ]);
    expect(emit).not.toHaveBeenCalledWith('beforeStop');
    expect(runCommand).not.toHaveBeenCalled();
  });

  describe('pre-restore backup', () => {
    let tempDir: string;

    class TestRestoreManager extends RestoreManager {
      constructor() {
        super(createCtx());
        this.tempDir = tempDir;
      }
    }

    afterEach(async () => {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    });

    async function setup() {
      const { backupFilePath, backupFileBaseName: taskId } = createBackupFile('rollback');
      tempDir = storagePathJoin('tmp', 'backups', taskId);
      await createBackupArchive(
        backupFilePath,
        createMetadata({ dialect: 'mysql', version: undefined, backupClientVersion: undefined }),
      );
      const adapter = database.getDBAdapter({ dialect: 'mysql', schema: 'source_schema' });
      const backup = vi.spyOn(adapter, 'backup').mockImplementation(async ({ dir }) => {
        await fs.promises.writeFile(path.join(dir, 'data'), 'safety backup');
      });
      const restore = vi.spyOn(adapter, 'restore').mockResolvedValue(undefined);
      const factory = vi.spyOn(database, 'getDBAdapter').mockReturnValueOnce(adapter);
      const manager = new TestRestoreManager();
      factory.mockRestore();
      const runCommand = vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
      const getStatus = () => app.cacheManager.getCache(RESTORE_TASKS_CACHE_NAME).get(taskId);
      return { manager, backupFilePath, taskId, backup, restore, runCommand, getStatus };
    }

    it.each(['mysqldump exited with code 2', 'dump error ignored by client'])(
      'never restores a partial dump or upgrades the app after a backup error (%s)',
      async (message) => {
        const { manager, backupFilePath, taskId, backup, restore, runCommand, getStatus } = await setup();
        const emit = vi.spyOn(app, 'emitAsync');
        backup.mockImplementationOnce(async ({ dir }) => {
          await fs.promises.writeFile(path.join(dir, 'data'), 'partial dump');
          throw new Error(message);
        });

        await manager.restoreFromBackup(path.basename(backupFilePath), taskId, undefined, true);

        await vi.waitFor(async () => {
          expect(await getStatus()).toEqual({ inProgress: false, message });
        });
        expect(emit).not.toHaveBeenCalledWith('beforeStop');
        expect(restore).not.toHaveBeenCalled();
        expect(runCommand).not.toHaveBeenCalled();
        expect(fs.existsSync(path.join(backup.mock.calls[0][0].dir, 'data'))).toBe(false);
      },
    );

    it.each(['beforeStop', 'afterStop'] as const)('resumes services without restoring if %s fails', async (event) => {
      const { manager, backupFilePath, taskId, backup, restore, runCommand, getStatus } = await setup();
      expect(app.cronJobManager.started).toBe(true);
      expect(app.eventQueue.isConnected()).toBe(true);
      app.once(event, () => {
        expect(app.cronJobManager.started).toBe(false);
        if (event === 'afterStop') {
          expect(app.eventQueue.isConnected()).toBe(false);
        }
        throw new Error(`${event} failed`);
      });

      await manager.restore(backupFilePath, taskId);

      await vi.waitFor(async () => {
        expect(await getStatus()).toEqual({ inProgress: false, message: `${event} failed` });
      });
      expect(app.cronJobManager.started).toBe(true);
      expect(app.eventQueue.isConnected()).toBe(true);
      expect(restore).not.toHaveBeenCalled();
      expect(runCommand).not.toHaveBeenCalled();
      expect(fs.existsSync(backup.mock.calls[0][0].dir)).toBe(false);
    });

    it('still resumes scheduled jobs and reports the stop error if a beforeStart hook fails', async () => {
      const { manager, backupFilePath, taskId, restore, runCommand, getStatus } = await setup();
      app.once('afterStop', () => {
        throw new Error('stop failed');
      });
      const resume = vi.fn(() => {
        throw new Error('resume failed');
      });
      app.once('beforeStart', resume);

      await manager.restore(backupFilePath, taskId);

      await vi.waitFor(async () => {
        expect(await getStatus()).toEqual({ inProgress: false, message: 'stop failed' });
      });
      expect(resume).toHaveBeenCalledOnce();
      expect(app.cronJobManager.started).toBe(true);
      expect(restore).not.toHaveBeenCalled();
      expect(runCommand).not.toHaveBeenCalled();
    });

    it('only reports success and removes the backup after the upgrade completes', async () => {
      const { manager, backupFilePath, taskId, backup, runCommand, getStatus } = await setup();
      const cache = await app.cacheManager.createCache({ name: RESTORE_TASKS_CACHE_NAME, store: 'memory' });
      await cache.set(taskId, { inProgress: true });
      runCommand.mockRestore();
      const upgrade = vi.spyOn(app, 'upgrade').mockImplementation(async () => {
        expect(await getStatus()).toEqual({ inProgress: true });
        expect(fs.existsSync(path.join(backup.mock.calls[0][0].dir, 'data'))).toBe(true);
      });

      await manager.restore(backupFilePath, taskId);

      await vi.waitFor(async () => {
        expect(await getStatus()).toEqual({ inProgress: false });
      });
      expect(upgrade).toHaveBeenCalledOnce();
      expect(fs.existsSync(backup.mock.calls[0][0].dir)).toBe(false);
    });

    it('keeps the backup after a tolerated import error even if the upgrade succeeds', async () => {
      const { manager, backupFilePath, taskId, backup, restore, runCommand, getStatus } = await setup();
      const message = 'pg_restore: warning: errors ignored on restore: 1';
      restore.mockRejectedValueOnce(new Error(message));

      await manager.restore(backupFilePath, taskId, undefined, true);

      await vi.waitFor(() => expect(runCommand).toHaveBeenCalledWith('upgrade'));
      expect(runCommand).toHaveBeenCalledTimes(1);
      expect(restore).toHaveBeenCalledTimes(1);
      expect(await getStatus()).toEqual({ inProgress: false, message });
      const rollbackFile = path.join(backup.mock.calls[0][0].dir, 'data');
      await expect(fs.promises.readFile(rollbackFile, 'utf8')).resolves.toBe('safety backup');
    });

    it.each([
      { scenario: 'successful import', importError: '', imports: 1 },
      { scenario: 'tolerated import error', importError: 'errors ignored on restore', imports: 1 },
      { scenario: 'successful rollback', importError: 'import failed', imports: 2 },
    ])('keeps the backup if upgrade fails after a $scenario', async ({ importError, imports }) => {
      const { manager, backupFilePath, taskId, backup, restore, runCommand, getStatus } = await setup();
      if (importError) {
        restore.mockRejectedValueOnce(new Error(importError));
      }
      runCommand.mockRestore();
      // Only import errors may be ignored in tolerant mode.
      const message = importError ? 'migration failed' : 'migration failed with ignored errors';
      const upgrade = vi.spyOn(app, 'upgrade').mockRejectedValue(new Error(message));

      await manager.restore(backupFilePath, taskId, undefined, true);

      await vi.waitFor(async () => {
        expect(await getStatus()).toEqual({ inProgress: false, message });
      });
      expect(upgrade).toHaveBeenCalledTimes(1);
      expect(restore).toHaveBeenCalledTimes(imports);
      const rollbackFile = path.join(backup.mock.calls[0][0].dir, 'data');
      await expect(fs.promises.readFile(rollbackFile, 'utf8')).resolves.toBe('safety backup');
    });

    it('keeps the backup if another active command prevents the upgrade from running', async () => {
      const { manager, backupFilePath, taskId, backup, restore, runCommand, getStatus } = await setup();
      runCommand.mockRestore();
      app.activatedCommand = { name: 'another-command' };

      await manager.restore(backupFilePath, taskId);

      await vi.waitFor(async () => {
        expect(await getStatus()).toEqual({ inProgress: false, message: 'Restore failed' });
      });
      expect(restore).toHaveBeenCalledTimes(1);
      expect(fs.existsSync(path.join(backup.mock.calls[0][0].dir, 'data'))).toBe(true);
    });

    it.each([false, true])('honors skipRevertOnError=%s after the database restore starts', async (skipRevert) => {
      const { manager, backupFilePath, taskId, backup, restore, runCommand } = await setup();
      restore.mockRejectedValueOnce(new Error('import failed'));

      await manager.restore(backupFilePath, taskId, undefined, true, skipRevert);

      await vi.waitFor(() => expect(runCommand).toHaveBeenCalledWith('upgrade'));
      expect(restore).toHaveBeenCalledTimes(skipRevert ? 1 : 2);
      expect(restore).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ filePath: path.join(tempDir, taskId, 'data') }),
      );
      const rollbackFile = path.join(backup.mock.calls[0][0].dir, 'data');
      if (skipRevert) {
        expect(fs.existsSync(rollbackFile)).toBe(true);
      } else {
        expect(restore).toHaveBeenLastCalledWith({
          filePath: rollbackFile,
          schema: 'source_schema',
        });
        await vi.waitFor(() => expect(fs.existsSync(rollbackFile)).toBe(false));
      }
    });

    it('keeps the completed backup for manual recovery if rollback fails', async () => {
      const { manager, backupFilePath, taskId, backup, restore, runCommand } = await setup();
      restore.mockRejectedValue(new Error('import failed'));

      await manager.restore(backupFilePath, taskId);

      await vi.waitFor(() => expect(runCommand).toHaveBeenCalledWith('upgrade'));
      expect(restore).toHaveBeenCalledTimes(2);
      const rollbackFile = path.join(backup.mock.calls[0][0].dir, 'data');
      await expect(fs.promises.readFile(rollbackFile, 'utf8')).resolves.toEqual('safety backup');
    });
  });

  it('restoreFromBackup', async () => {
    const { backupFileBaseName, backupFilePath } = createBackupFile('restore-from-backup');
    await fs.promises.writeFile(backupFilePath, 'mocked backup file');
    const ctx = {
      app: app,
      logger: app.logger,
      i18n: app.i18n,
    };
    const restoreManager = new RestoreManager(ctx);
    const restoreSpy = vi.spyOn(restoreManager, 'restore').mockResolvedValue(undefined);
    await restoreManager.restoreFromBackup(`${backupFileBaseName}.${BACKUP_EXTENSION}`, 'task_id');
    expect(restoreSpy).toHaveBeenCalled();
  });

  it('restoreFromBackup should reject sibling files that only match the backup directory prefix', async () => {
    const ctx = {
      app,
      logger: app.logger,
      i18n: app.i18n,
    };
    const restoreManager = new RestoreManager(ctx);
    const siblingDir = path.join(path.dirname(backupFilesFolder), 'main_evil');
    const siblingFileName = `prefix-collision.${BACKUP_EXTENSION}`;
    const siblingFilePath = path.join(siblingDir, siblingFileName);

    try {
      await fs.promises.mkdir(siblingDir, { recursive: true });
      await fs.promises.writeFile(siblingFilePath, 'malicious sibling file');

      await expect(restoreManager.restoreFromBackup(`../main_evil/${siblingFileName}`, 'task_id')).rejects.toThrow(
        /(FILE_NOT_FOUND|not found)/,
      );
    } finally {
      await fs.promises.unlink(siblingFilePath).catch(() => {});
      await fs.promises.rm(siblingDir, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('restoreFromUpload', async () => {
    const { backupFilePath } = createBackupFile('restore-from-upload');
    await fs.promises.writeFile(backupFilePath, 'mocked backup file');
    const ctx = {
      app: app,
      logger: app.logger,
      i18n: app.i18n,
    };
    const restoreManager = new RestoreManager(ctx);
    const restoreSpy = vi.spyOn(restoreManager, 'restore').mockResolvedValue(undefined);
    await restoreManager.restoreFromUpload(
      {
        path: backupFilePath,
      } as unknown as Express.Multer.File,
      'task_id',
    );
    expect(restoreSpy).toHaveBeenCalled();
  });

  it('restore', async () => {
    const { backupFilePath } = createBackupFile('restore');
    await createBackupArchive(backupFilePath, await createMetadataCompatibleWithCurrentDb());
    const runCommandSpy = vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
    const ctx = {
      app: app,
      logger: app.logger,
      i18n: app.i18n,
    };
    let settings = await app.db.getRepository(SETTINGS).findOne();
    // before the restore, the backup encryption should be disabled
    expect(settings.encryptionPassword).toBe('');
    await app.db
      .getRepository(SETTINGS)
      .update({ values: { encryptionPassword: '123456' }, filterByTk: settings.get('id') });
    // update the settings to enable the backup encryption
    settings = await app.db.getRepository(SETTINGS).findOne();
    expect(settings.encryptionPassword).toBe('123456');

    const restoreManager = new RestoreManager(ctx, {
      dialect: 'postgres',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 5432,
      schema: 'source_schema',
    });
    await restoreManager.restore(backupFilePath, 'task_id');
    await vi.waitFor(() => {
      expect(runCommandSpy).toHaveBeenCalledWith('upgrade');
    });
    settings = await app.db.getRepository(SETTINGS).findOne();
    // after the restore, the backup encryption should be disabled
    expect(settings.encryptionPassword).toBe('');
  });

  it('restore with tolerentMode', async () => {
    const { backupFilePath } = createBackupFile('restore-tolerent-mode');
    await createBackupArchive(backupFilePath, createMetadata());
    const ctx = {
      app: app,
      logger: app.logger,
      i18n: app.i18n,
    };
    let settings = await app.db.getRepository(SETTINGS).findOne();
    // before the restore, the backup encryption should be disabled
    expect(settings.encryptionPassword).toBe('');
    await app.db
      .getRepository(SETTINGS)
      .update({ values: { encryptionPassword: '123456' }, filterByTk: settings.get('id') });
    // update the settings to enable the backup encryption
    settings = await app.db.getRepository(SETTINGS).findOne();
    expect(settings.encryptionPassword).toBe('123456');

    const restoreManager = new RestoreManager(ctx, {
      dialect: 'postgres',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 5432,
      schema: 'source_schema',
    });
    const tolerentMode = true;
    const runCommandSpy = vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
    await restoreManager.restore(backupFilePath, 'task_id', undefined, tolerentMode);
    await vi.waitFor(() => {
      expect(runCommandSpy).toHaveBeenCalledTimes(1);
    });
    settings = await app.db.getRepository(SETTINGS).findOne();
    // after the restore, the backup encryption should be disabled
    expect(settings.encryptionPassword).toBe('');
  });

  it('throws on PostgreSQL schema mismatch by default', async () => {
    await createBackupArchive(schemaMismatchBackupFilePath, createMetadata());
    const restoreManager = new RestoreManager(createCtx(), {
      dialect: 'postgres',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 5432,
      schema: 'target_schema',
    });

    await expect(
      restoreManager.restore(schemaMismatchBackupFilePath, 'task_id', undefined, true, true),
    ).rejects.toThrow(/database schema mismatch/i);
  });

  it('allows PostgreSQL schema mismatch with force schema restore', async () => {
    vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
    await createBackupArchive(schemaMismatchBackupFilePath, createMetadata());
    const restoreManager = new RestoreManager(createCtx(), {
      dialect: 'postgres',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 5432,
      schema: 'target_schema',
    });

    await expect(
      restoreManager.restore(schemaMismatchBackupFilePath, 'task_id', undefined, true, true, {
        forceSchemaRestore: true,
      }),
    ).resolves.toBeUndefined();
    await sleep(3000);
    expect(app.runCommandThrowError).toHaveBeenCalledWith('upgrade');
  });

  it('allows Kingbase schema mismatch with force schema restore', async () => {
    vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
    await createBackupArchive(
      schemaMismatchBackupFilePath,
      createMetadata({
        dialect: 'kingbase',
        toolchain: 'kingbase',
        version: 'KingbaseES V009R001C010',
        backupClientVersion: 'sys_dump (KingbaseES) V009R001C010',
      }),
    );
    const restoreManager = new RestoreManager(createCtx(), {
      dialect: 'kingbase',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 54321,
      schema: 'target_schema',
    });

    await expect(
      restoreManager.restore(schemaMismatchBackupFilePath, 'task_id', undefined, true, true, {
        forceSchemaRestore: true,
      }),
    ).resolves.toBeUndefined();
    await sleep(3000);
    expect(app.runCommandThrowError).toHaveBeenCalledWith('upgrade');
  });

  it('infers PostgreSQL toolchain for legacy Kingbase backups created by pg_dump', async () => {
    const runCommandSpy = vi.spyOn(app, 'runCommandThrowError').mockResolvedValue(app.cli);
    const { backupFilePath } = createBackupFile('kingbase-pg-toolchain');
    await createBackupArchive(
      backupFilePath,
      createMetadata({
        dialect: 'kingbase',
        schema: 'source_schema',
        version: 'KingbaseES V009R001C010',
        backupClientVersion: 'pg_dump (PostgreSQL) 17.2',
      }),
    );
    const mockedSpawn = cp.spawn as unknown as Mock;
    mockedSpawn.mockClear();
    const restoreManager = new RestoreManager(createCtx(), {
      dialect: 'kingbase',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 54321,
      schema: 'source_schema',
    });

    await restoreManager.restore(backupFilePath, 'task_id', undefined, true, true);

    await vi.waitFor(() => {
      expect(mockedSpawn.mock.calls.some(([command]) => String(command).includes('pg_restore'))).toBe(true);
    });
    expect(mockedSpawn.mock.calls.some(([, , options]) => options.env?.PGPASSWORD === 'test')).toBe(true);
    await vi.waitFor(() => expect(runCommandSpy).toHaveBeenCalledWith('upgrade'));
  });

  it('does not ignore dialect mismatch with force schema restore', async () => {
    await createBackupArchive(schemaMismatchBackupFilePath, createMetadata({ dialect: 'mysql' }));
    const restoreManager = new RestoreManager(createCtx(), {
      dialect: 'postgres',
      username: 'test',
      password: 'test',
      database: 'test',
      host: 'localhost',
      port: 5432,
      schema: 'target_schema',
    });

    await expect(
      restoreManager.restore(schemaMismatchBackupFilePath, 'task_id', undefined, true, true, {
        forceSchemaRestore: true,
      }),
    ).rejects.toThrow(/database dialect mismatch/i);
  });

  it('passes force from backup CLI API to restore manager', async () => {
    const restoreSpy = vi.spyOn(RestoreManager.prototype, 'restore').mockResolvedValue(undefined);
    const next = vi.fn();
    const ctx = {
      app: createResourceApp(createStatusCache()),
      action: {
        params: {
          name: `backup.${BACKUP_EXTENSION}`,
          force: 'true',
        },
      },
      request: {
        body: {},
      },
      throw: (_status: number, message: string) => {
        throw new Error(message);
      },
    };

    await backupCliResource.actions.restore(ctx as any, next);

    expect(restoreSpy).toHaveBeenCalledWith(
      path.resolve(storagePathJoin('backups', 'main'), `backup.${BACKUP_EXTENSION}`),
      expect.any(String),
      undefined,
      true,
      false,
      {
        forceSchemaRestore: true,
      },
    );
    expect(next).toHaveBeenCalled();
    restoreSpy.mockRestore();
  });

  it('marks backups restore task as failed when restoreFromBackup rejects early', async () => {
    const statusCache = createStatusCache();
    const restoreSpy = vi
      .spyOn(RestoreManager.prototype, 'restoreFromBackup')
      .mockRejectedValue(new Error('Invalid backup name'));
    const ctx = {
      app: createResourceApp(statusCache),
      request: {
        body: {
          name: `backup.${BACKUP_EXTENSION}`,
          password: 'secret',
        },
      },
    };

    await expect(backupsResource.actions.restore(ctx as any, vi.fn())).rejects.toThrow('Invalid backup name');

    const taskId = statusCache.set.mock.calls[0][0];
    expect(statusCache.set).toHaveBeenNthCalledWith(1, taskId, {
      inProgress: true,
    });
    expect(statusCache.set).toHaveBeenNthCalledWith(2, taskId, {
      inProgress: false,
      message: 'Invalid backup name',
    });

    restoreSpy.mockRestore();
  });

  it('marks backups upload restore task as failed when restoreFromUpload rejects early', async () => {
    const taskId = 'backups-upload';
    const uploadPath = path.join(backupFilesFolder, `${taskId}.${BACKUP_EXTENSION}`);
    await fs.promises.writeFile(uploadPath, 'temp backup upload');

    const statusCache = createStatusCache();
    const restoreSpy = vi
      .spyOn(RestoreManager.prototype, 'restoreFromUpload')
      .mockRejectedValue(new Error('Invalid upload file'));
    const ctx = {
      app: createResourceApp(statusCache),
      request: {
        file: {
          path: uploadPath,
        },
        body: {
          password: 'secret',
        },
      },
    };

    await expect(backupsResource.actions.upload(ctx as any, vi.fn())).rejects.toThrow('Invalid upload file');

    const restoreTaskId = statusCache.set.mock.calls[0][0];
    expect(statusCache.set).toHaveBeenNthCalledWith(1, restoreTaskId, {
      inProgress: true,
    });
    expect(statusCache.set).toHaveBeenNthCalledWith(2, restoreTaskId, {
      inProgress: false,
      message: 'Invalid upload file',
    });
    expect(fs.existsSync(uploadPath)).toBe(false);

    restoreSpy.mockRestore();
  });

  it('marks backup CLI restore task as failed when backup name validation fails early', async () => {
    const statusCache = createStatusCache();
    const ctx = {
      app: createResourceApp(statusCache),
      action: {
        params: {
          name: `../backup.${BACKUP_EXTENSION}`,
        },
      },
      request: {
        body: {},
      },
      throw: (_status: number, message: string) => {
        throw new Error(message);
      },
    };

    await expect(backupCliResource.actions.restore(ctx as any, vi.fn())).rejects.toThrow('Invalid backup name');

    const taskId = statusCache.set.mock.calls[0][0];
    expect(statusCache.set).toHaveBeenNthCalledWith(1, taskId, {
      inProgress: true,
    });
    expect(statusCache.set).toHaveBeenNthCalledWith(2, taskId, {
      inProgress: false,
      message: 'Invalid backup name',
    });
  });

  it('marks backup CLI upload restore task as failed when restore rejects early', async () => {
    const taskId = 'backup-cli-upload';
    const uploadPath = path.join(backupFilesFolder, `${taskId}.${BACKUP_EXTENSION}`);
    await fs.promises.writeFile(uploadPath, 'temp backup upload');

    const statusCache = createStatusCache();
    const restoreSpy = vi
      .spyOn(RestoreManager.prototype, 'restore')
      .mockRejectedValue(new Error('Invalid backup file'));
    const ctx = {
      app: createResourceApp(statusCache),
      action: {
        params: {},
      },
      request: {
        body: {},
        file: {
          path: uploadPath,
        },
      },
    };

    await expect(backupCliResource.actions.restoreUpload(ctx as any, vi.fn())).rejects.toThrow('Invalid backup file');

    const restoreTaskId = statusCache.set.mock.calls[0][0];
    expect(statusCache.set).toHaveBeenNthCalledWith(1, restoreTaskId, {
      inProgress: true,
    });
    expect(statusCache.set).toHaveBeenNthCalledWith(2, restoreTaskId, {
      inProgress: false,
      message: 'Invalid backup file',
    });
    expect(fs.existsSync(uploadPath)).toBe(false);

    restoreSpy.mockRestore();
  });
});
