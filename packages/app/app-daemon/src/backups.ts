import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, open, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  backupPath,
  type BackupToolReport,
  type BackupTransfer,
  type NodeIdentity,
} from '@nocobase/app-daemon-protocol';
import { apiPath, type Settings, writePrivateJson } from './config.js';
import { mainRequest, validCache, writeDownload } from './main-client.js';

const clients = {
  sqlite: [],
  postgres: ['pg_dump', 'pg_restore', 'psql'],
  mysql: ['mysqldump', 'mysql'],
  mariadb: ['mariadb-dump', 'mariadb'],
} as const;

export async function probeBackupTools(): Promise<BackupToolReport[]> {
  return Promise.all(
    (Object.keys(clients) as (keyof typeof clients)[]).map(
      async (database) => ({
        database,
        tools: await Promise.all(
          clients[database].map(async (name) => {
            try {
              const { stdout } = await promisify(execFile)(
                name,
                ['--version'],
                {
                  timeout: 3000,
                  maxBuffer: 8192,
                  env: { PATH: process.env.PATH, LANG: 'C' },
                },
              );
              return {
                name,
                version: stdout.trim().split('\n')[0]?.slice(0, 128) || null,
              };
            } catch {
              return { name, version: null };
            }
          }),
        ),
      }),
    ),
  );
}

// The validated IDs are the only path components from Main. Never follow a URL supplied by a peer.
export async function transferBackup(
  settings: Settings,
  identity: NodeIdentity,
  { record, grant, direction, createDatabase }: BackupTransfer,
  shutdown: AbortSignal,
): Promise<void> {
  const { appId, backupId, size, sha256 } = record;
  const directory = path.join(settings.directory, 'volumes', appId, 'backups');
  const file = path.join(directory, backupId + '.tar.gz');
  const url = new URL(
    apiPath(settings, backupPath).slice(1) + backupId,
    settings.main,
  );
  const signal = AbortSignal.any([shutdown, AbortSignal.timeout(30 * 60_000)]);
  const headers = {
    Authorization: 'Bearer ' + identity.credential,
    'X-Deployment-Backup-Token': grant,
  };
  if (direction === 'upload') {
    if ((await stat(file)).size !== size)
      throw new Error('Unexpected backup size.');
    const response = await mainRequest(
      settings,
      url,
      {
        ...headers,
        'Content-Type': 'application/gzip',
        'Content-Length': String(size),
      },
      createReadStream(file, { signal }),
      { signal },
    );
    response.resume();
    if (response.statusCode !== 204) throw new Error('Backup upload failed.');
    return;
  }
  if (!(await validCache(file, { size, digest: sha256 }, signal))) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const temporary = file + '.' + randomUUID() + '.tmp';
    try {
      const response = await mainRequest(settings, url, headers, undefined, {
        signal,
      });
      if (
        response.statusCode !== 200 ||
        response.headers['content-length'] !== String(size)
      ) {
        response.destroy();
        throw new Error('Invalid backup download.');
      }
      const hash = createHash('sha256');
      let bytes = 0;
      await writeDownload(response, temporary, signal, (chunk) => {
        bytes += chunk.length;
        if (bytes > size) throw new Error('Unexpected backup size.');
        hash.update(chunk);
      });
      if (bytes !== size || hash.digest('hex') !== sha256)
        throw new Error('Invalid backup archive.');
      await rename(temporary, file);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  if (createDatabase) {
    const volume = path.dirname(directory);
    const storage = path.join(volume, 'storage');
    for (const dir of [volume, storage]) {
      if (dir === storage) await mkdir(dir, { recursive: true, mode: 0o700 });
      if (!(await lstat(dir)).isDirectory())
        throw new Error('Invalid volume directory.');
    }
    const database = path.join(storage, 'database.sqlite');
    try {
      await (await open(database, 'wx', 0o600)).close();
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code !== 'EEXIST' ||
        !(await lstat(database)).isFile()
      )
        throw error;
    }
  }
  await writePrivateJson(path.join(directory, backupId + '.json'), record);
}
