import { randomUUID } from 'node:crypto';
import {
  mkdir,
  open,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { hostname } from 'node:os';
import path from 'node:path';

import { Config } from './config.js';
import { yamlParser } from './parsers/yaml.js';
import {
  applyConfigStoreChanges,
  configStoreValue,
  ConfigRevisionConflictError,
  ConfigStoreError,
  ConfigStoreUnavailableError,
  type ConfigStore,
  type ConfigStoreSnapshot,
} from './store.js';
import { isConfigMap } from './value.js';
import { applyConfigChanges, configTextRevision } from './yaml-editor.js';

const writes = new Map<string, Promise<unknown>>();

export interface FileConfigStoreOptions {
  readonly shared?: boolean;
  readonly isSecret: (path: string, value?: unknown) => boolean;
}

export function createFileConfigStore(
  filePath: string,
  options: FileConfigStoreOptions,
): ConfigStore {
  const file = path.resolve(filePath);
  if (!/\.ya?ml$/iu.test(file)) {
    throw new ConfigStoreUnavailableError(
      'The configuration store file must be YAML.',
    );
  }
  const targetPath = async (): Promise<string> => {
    try {
      return await realpath(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      return file;
    }
  };
  return {
    name: 'file',
    shared: options.shared ?? false,
    async read() {
      try {
        return readSnapshot(await readText(await targetPath()), options);
      } catch (error) {
        throw safeFileError(error);
      }
    },
    async write(changes, { expectedRevision }) {
      try {
        const target = await targetPath();
        const pending = (writes.get(target) ?? Promise.resolve())
          .catch(() => undefined)
          .then(async () => {
            await mkdir(path.dirname(target), { recursive: true });
            const lockPath = `${target}.lock`;
            const lock = await open(lockPath, 'wx', 0o600).catch(
              async (error: NodeJS.ErrnoException) => {
                if (error.code !== 'EEXIST') throw error;
                if (await isAbandonedLock(lockPath))
                  throw new ConfigStoreUnavailableError(
                    `The YAML configuration store lock ${lockPath} was left by a process on this host that has exited. Remove that file once no other process is writing the store, then retry.`,
                  );
                throw new ConfigRevisionConflictError();
              },
            );
            await lock.writeFile(
              JSON.stringify({ host: hostname(), pid: process.pid }),
            );
            const temporary = `${target}.${randomUUID()}.tmp`;
            try {
              const previous = await readText(target);
              const snapshot = readSnapshot(previous, options);
              if (snapshot.revision !== expectedRevision)
                throw new ConfigRevisionConflictError();
              for (const change of changes) {
                if (
                  change.op === 'set' &&
                  options.isSecret(change.path, change.value)
                )
                  throw secretError();
              }
              applyConfigStoreChanges(snapshot.entries, changes);
              const next = applyConfigChanges(previous, changes);
              if (next.changed.length === 0) return snapshot;
              const result = readSnapshot(next.text, options);
              await writeFile(temporary, next.text, {
                flag: 'wx',
                mode: 0o600,
              });
              if (
                configTextRevision(await readText(target)) !== expectedRevision
              ) {
                throw new ConfigRevisionConflictError();
              }
              await rename(temporary, target);
              return result;
            } finally {
              try {
                await rm(temporary, { force: true });
              } finally {
                try {
                  await lock.close();
                } finally {
                  await rm(lockPath, { force: true });
                }
              }
            }
          });
        writes.set(target, pending);
        try {
          return await pending;
        } finally {
          if (writes.get(target) === pending) writes.delete(target);
        }
      } catch (error) {
        throw safeFileError(error);
      }
    },
  };
}

/**
 * Whether the lock names a process on this host that no longer runs. A lock from another host, or one whose owner
 * cannot be read, is treated as held, so recovery never removes a lock another process may still own.
 */
async function isAbandonedLock(lockPath: string): Promise<boolean> {
  try {
    const owner = JSON.parse(await readFile(lockPath, 'utf8')) as {
      host?: unknown;
      pid?: unknown;
    };
    if (owner.host !== hostname() || !Number.isInteger(owner.pid)) return false;
    process.kill(owner.pid as number, 0);
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ESRCH';
  }
}

function secretError(): ConfigStoreError {
  return new ConfigStoreError(
    'CONFIG_SECRET_REQUIRES_SEALED_STORE',
    'Use a sealed configuration store for sensitive values.',
  );
}

async function readText(file: string): Promise<string> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
    throw error;
  }
}

function readSnapshot(
  text: string,
  options: FileConfigStoreOptions,
): ConfigStoreSnapshot {
  const config = new Config(
    {},
    yamlParser().parse(Buffer.from(text.trim() ? text : '{}')),
  );
  const entries = Object.fromEntries(
    config.keys().flatMap((key) => {
      const value = config.get(key);
      if (isConfigMap(value)) return [];
      if (options.isSecret(key, value)) throw secretError();
      return [[key, configStoreValue(value)]];
    }),
  );
  return {
    revision: configTextRevision(text),
    entries: applyConfigStoreChanges(entries, []),
  };
}

function safeFileError(error: unknown): ConfigStoreError {
  return error instanceof ConfigStoreError
    ? error
    : new ConfigStoreUnavailableError(
        'Could not access the YAML configuration store.',
      );
}
