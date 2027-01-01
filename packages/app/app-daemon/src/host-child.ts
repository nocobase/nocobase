import { runAppHostCli } from '@nocobase/app-host';
import { hostShutdownTimeoutMs, withHomeLock } from './lock.js';

// The child owns the volume until exit, including disconnected shutdown.
// The operation log's owner.json survives exit and cannot establish volume ownership.
const volumes = process.env.APP_VOLUMES_DIR;
if (!volumes) throw new Error('Missing Host volume directory');
await withHomeLock(
  volumes,
  async () => {
    if (!process.connected) throw new Error('Detached Host');
    // SQLite can delay delivery of a disconnect until after the lock is granted.
    // Exit only if the managed Host hasn't installed its own drain handler yet.
    process.prependOnceListener('disconnect', () => {
      if (process.listenerCount('disconnect') === 0) process.exit(1);
    });
    runAppHostCli();
    await new Promise<void>((resolve) => process.once('exit', () => resolve()));
  },
  '.daemon-host.lock',
  hostShutdownTimeoutMs,
);
