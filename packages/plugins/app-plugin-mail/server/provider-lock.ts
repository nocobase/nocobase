import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const local = new Map<string, Promise<void>>();
// The lock spans the account count and config commit, or the final config check
// and account insert. Remote authorization never holds it.
export async function withProviderLock<T>(
  app: Pick<AppPluginApplication, 'container'>,
  name: string,
  run: () => Promise<T>,
): Promise<T> {
  if (app.container.has(concurrencyServiceToken)) {
    const manager = await app.container
      .resolve(concurrencyServiceToken)
      .getManager();
    const lock = await manager.createSynchronous('mail:provider:' + name);
    return lock.run(run);
  }
  const previous = local.get(name) ?? Promise.resolve();
  const pending = previous.then(run);
  const done = pending.then(
    () => undefined,
    () => undefined,
  );
  local.set(name, done);
  try {
    return await pending;
  } finally {
    if (local.get(name) === done) local.delete(name);
  }
}
