import { createHash } from 'node:crypto';
import {
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout } from 'node:timers/promises';
import { serialize } from 'node:v8';
import { isMainThread } from 'node:worker_threads';
import type { MigrationSource, SeedSource } from '@nocobase/db';
import type { TestDatabaseEnvironment } from '@nocobase/db/testing';

const extensions = ['.js', '.mjs', '.cjs', '.ts'];

function missing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

async function sourceFingerprint(
  source: MigrationSource | SeedSource,
): Promise<unknown> {
  const directory = path.resolve(source.directory);
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    (error: unknown) => {
      if (missing(error)) return [];
      throw error;
    },
  );
  const files = entries
    .filter(
      (entry) =>
        entry.name === '.manifest.json' ||
        (entry.isFile() &&
          !entry.name.startsWith('.') &&
          !entry.name.endsWith('.d.ts') &&
          (source.extensions ?? extensions).includes(path.extname(entry.name))),
    )
    .map((entry) => entry.name)
    .sort();
  const fingerprints = await Promise.all(
    files.map(async (file) => {
      const { mtimeNs, ctimeNs, size, ino } = await stat(
        path.join(directory, file),
        { bigint: true },
      );
      return [file, mtimeNs, ctimeNs, size, ino];
    }),
  );
  return [{ ...source, directory }, fingerprints];
}

/** Forks share the runner's PID as their parent. Threads already run in that process. */
export function templateOwnerPid(): number {
  return process.env.VITEST_WORKER_ID && isMainThread && process.send
    ? process.ppid
    : process.pid;
}

export async function sqliteTemplateKey(
  names: readonly string[],
  migrations: readonly MigrationSource[],
  seeds: readonly SeedSource[],
): Promise<string | undefined> {
  // A source's applicability configuration can contain values that only exist in the caller.
  try {
    serialize([migrations, seeds]);
  } catch {
    return undefined;
  }
  const fingerprints = await Promise.all([
    Promise.all(migrations.map(sourceFingerprint)),
    Promise.all(seeds.map(sourceFingerprint)),
  ]);
  return createHash('sha256')
    .update(
      serialize([
        'sqlite-template-v1',
        new URL(import.meta.url).pathname,
        process.cwd(),
        names,
        fingerprints,
      ]),
    )
    .digest('hex');
}

function cacheRoot(env: TestDatabaseEnvironment): string {
  return env.NOCOBASE_TEST_DB_SQLITE_DIRECTORY
    ? path.resolve(env.NOCOBASE_TEST_DB_SQLITE_DIRECTORY, '.templates')
    : path.join(tmpdir(), 'nocobase-test-templates');
}

export async function removeStaleSqliteTemplates(
  env: TestDatabaseEnvironment,
  prefix: string,
  isRunning: (pid: number) => boolean,
): Promise<void> {
  const directory = cacheRoot(env);
  const entries = await readdir(directory).catch((error: unknown) => {
    if (missing(error)) return [];
    throw error;
  });
  await Promise.all(
    entries.map(async (entry) => {
      if (!entry.startsWith(prefix)) return;
      const pid = Number(entry.slice(prefix.length));
      if (Number.isSafeInteger(pid) && pid > 0 && !isRunning(pid)) {
        await rm(path.join(directory, entry), { recursive: true, force: true });
      }
    }),
  );
}

/** Only the lock holder builds. It publishes the list of closed database files in one rename. */
export async function sharedSqliteTemplate(
  env: TestDatabaseEnvironment,
  owner: string,
  key: string,
  build: (
    publish: (names: readonly string[]) => Promise<void>,
  ) => Promise<readonly string[]>,
): Promise<readonly string[] | undefined> {
  const directory = path.join(cacheRoot(env), owner);
  const ready = path.join(directory, key);
  const lock = ready + '.lock';
  const pending = path.join(lock, 'databases');
  const fallback = path.join(lock, 'fallback');
  const readReady = async (): Promise<readonly string[] | undefined> => {
    const value = await readFile(ready, 'utf8').catch((error: unknown) => {
      if (missing(error)) return undefined;
      throw error;
    });
    if (value === undefined) return undefined;
    const names = value.split('\n');
    if (
      !names.every(
        (name) => name.startsWith(owner + '_') && /^[a-z0-9_]+$/u.test(name),
      )
    ) {
      throw new Error(`Invalid SQLite test template at "${ready}".`);
    }
    return names;
  };
  const published = await readReady();
  if (published) return published;
  await mkdir(directory, { recursive: true, mode: 0o700 });
  // Leave time for the caller to migrate a private database within its test hook.
  const deadline = performance.now() + 8_000;
  do {
    const names = await readReady();
    if (names) return names;
    try {
      await mkdir(lock, { mode: 0o700 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      const abandoned = await stat(fallback).then(
        () => true,
        (error: unknown) => {
          if (missing(error)) return false;
          throw error;
        },
      );
      if (abandoned) return readReady();
      await setTimeout(25);
      continue;
    }
    try {
      return (
        (await readReady()) ??
        (await build(async (sources) => {
          await writeFile(pending, sources.join('\n'));
          await rename(pending, ready);
        }))
      );
    } finally {
      await rm(lock, { recursive: true, force: true });
    }
  } while (performance.now() < deadline);
  // A terminated worker can leave its lock behind. Let other callers fall back immediately.
  // A slow builder can still publish, and removing its lock also removes this marker.
  await writeFile(fallback, '').catch((error: unknown) => {
    if (!missing(error)) throw error;
  });
  return readReady();
}
