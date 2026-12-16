/** CPU-heavy archive work runs outside the application Host. */
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { extractArchive } from '@nocobase/tar';

const [mode, archive, destination] = process.argv.slice(2);
const controller = new AbortController();
if (mode === 'extract') {
  process.once('SIGTERM', () => {
    controller.abort();
    process.send?.({ cancelling: true });
  });
}
let finished = false;
process.once('disconnect', () => {
  if (mode === 'extract') controller.abort();
  else if (!finished) process.exit(1);
});

async function main(): Promise<void> {
  if (!archive) throw new Error('Missing archive path');
  if (mode === 'hash') {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive))
      hash.update(chunk as Buffer);
    process.send?.({ result: hash.digest('hex') });
  } else if (mode === 'extract' && destination) {
    await extractArchive(archive, destination, {
      reservedRootPaths: ['.nocobase-artifact.json'],
      signal: controller.signal,
    });
    process.send?.({ result: '' });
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
