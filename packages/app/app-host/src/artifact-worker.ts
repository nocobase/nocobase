/** CPU-heavy archive work runs outside the application Host. */
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { extractArchive } from '@nocobase/tar';

const [mode, archive, destination] = process.argv.slice(2);
const controller = new AbortController();
if (mode === 'extract') {
  process.once('SIGTERM', () => {
    controller.abort();
  });
}
let finished = false;
process.once('disconnect', () => {
  if (finished) return;
  // If the Host disappears there is nobody left to escalate cancellation.
  if (mode === 'extract' && process.platform !== 'win32')
    process.kill(-process.pid, 'SIGKILL');
  process.exit(1);
});

async function main(): Promise<void> {
  if (!archive) throw new Error('Missing archive path');
  if (mode === 'hash') {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive))
      hash.update(chunk as Buffer);
    if (process.connected) process.send?.({ result: hash.digest('hex') });
  } else if (mode === 'extract' && destination) {
    await extractArchive(archive, destination, {
      inheritProcessGroup: true,
      reservedRootPaths: ['.nocobase-artifact.json'],
      signal: controller.signal,
    });
    if (process.connected) process.send?.({ result: '' });
  } else throw new Error('Invalid artifact worker operation');
}
main()
  .catch((error: unknown) => {
    if (process.connected)
      process.send?.({
        error: error instanceof Error ? error.message : String(error),
      });
    process.exitCode = 1;
  })
  .finally(() => {
    finished = true;
    if (process.connected) process.disconnect();
  });
