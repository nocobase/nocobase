import { channel } from 'node:diagnostics_channel';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// tsx watch stays alive when the application exits. Observe its actual
// child so only a replacement requested by tsx counts as a restart.
const preload = new URL('./backend-watch.mjs', import.meta.url).href;
channel('child_process').subscribe(({ process: child }) => {
  child.once('spawn', () => {
    if (!child.spawnargs.includes(preload)) return;
    const relay = (message) => {
      if (process.connected && message?.channel === 'nocobase:dev') {
        process.send(message);
      }
    };
    child.on('message', relay);
    child.once('exit', (code, signal) => {
      child.off('message', relay);
      if (child.killed) {
        if (process.connected) process.send({ type: 'restart' });
        return;
      }
      console.error(
        `[dev] Application server exited unexpectedly on 127.0.0.1:${process.env.APP_SERVER_PORT} (code=${code}, signal=${signal}). Stopping dev.`,
      );
      process.exit(code || 1);
    });
  });
});

const require = createRequire(path.join(process.cwd(), 'package.json'));
process.argv[1] = require.resolve('tsx/cli');
await import(pathToFileURL(process.argv[1]).href);
