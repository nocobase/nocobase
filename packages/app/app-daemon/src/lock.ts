import { mkdir, open } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Allow the previous child its full shutdown window after a Daemon crash.
export const hostShutdownTimeoutMs = 30_000;

export class DaemonLockBusyError extends Error {}

/** An exclusive SQLite transaction is released by the OS if the process exits. */
export async function withHomeLock<T>(
  home: string,
  action: () => Promise<T>,
  lockName = 'daemon.lock',
  timeout = 0,
): Promise<T> {
  await mkdir(home, { recursive: true, mode: 0o700 });
  const file = path.join(home, lockName);
  const lockFile = await open(file, 'a', 0o600);
  await lockFile.close();
  const lock = new DatabaseSync(file, { timeout });
  try {
    try {
      lock.exec('BEGIN EXCLUSIVE');
    } catch (error) {
      if ((error as { errcode?: number }).errcode !== 5) throw error;
      throw new DaemonLockBusyError(
        'Another process is using this Daemon home.',
        {
          cause: error,
        },
      );
    }
    return await action();
  } finally {
    lock.close();
  }
}
