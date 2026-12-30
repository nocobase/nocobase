import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';

import { DOMAIN } from './namespace.js';

/** How long a change waits for another one of the same disk before it is refused. */
const LOCK_WAIT_MS = 10_000;

const local = new Map<string, Promise<void>>();

/** The concurrency plugin is optional: an application with one instance needs no shared lock. */
async function concurrencyToken() {
  try {
    const module = await import('@nocobase/app-plugin-concurrency/server');
    return module.concurrencyServiceToken;
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND' &&
      (error as Error).message.includes(
        "Cannot find package '@nocobase/app-plugin-concurrency'",
      )
    )
      return undefined;
    throw error;
  }
}

/** Runs one change of a disk at a time: across instances with the concurrency plugin, else on this instance. */
export async function withDiskLock(
  app: Pick<AppPluginApplication, 'container'>,
  name: string,
  run: () => Promise<void>,
): Promise<void> {
  const token = await concurrencyToken();
  if (token && app.container.has(token)) {
    const manager = await app.container.resolve(token).getManager();
    const lock = await manager.createSynchronous(`file:disk:${name}`);
    const { acquired } = await lock.tryRun(run, LOCK_WAIT_MS);
    if (!acquired)
      throw new ApiError({
        status: 'ABORTED',
        reason: 'FILE_STORAGE_BUSY',
        domain: DOMAIN,
        message: 'Another change to this disk is in progress.',
      });
    return;
  }
  const pending = (local.get(name) ?? Promise.resolve()).then(run);
  const done = pending.catch(() => undefined);
  local.set(name, done);
  try {
    await pending;
  } finally {
    if (local.get(name) === done) local.delete(name);
  }
}
