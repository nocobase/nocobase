import { randomUUID } from 'node:crypto';
import { mkdir, open, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

/** Windows refuses to replace a file another process has open; that passes quickly. */
const RENAME_RETRIES = 10;
const RETRYABLE_RENAME_ERRORS = new Set(['EPERM', 'EBUSY', 'EACCES']);

export async function writeState(
  filePath: string,
  serialized: unknown,
  kind: 'job' | 'schedule',
): Promise<void> {
  const directory = path.dirname(filePath);
  await mkdir(directory, { recursive: true });
  const temporary = path.join(
    directory,
    `.${path.basename(filePath)}.${randomUUID()}.tmp`,
  );
  try {
    const handle = await open(temporary, 'wx');
    try {
      await handle.writeFile(`${JSON.stringify(serialized, null, 2)}\n`);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await replace(temporary, filePath);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined);
    throw new Error(`Failed to write ${kind} state file ${filePath}.`, {
      cause: error,
    });
  }
}
async function replace(source: string, target: string): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rename(source, target);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code ?? '';
      if (attempt >= RENAME_RETRIES || !RETRYABLE_RENAME_ERRORS.has(code))
        throw error;
      await sleep(attempt * 5);
    }
  }
}
