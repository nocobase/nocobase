import { channel } from 'node:diagnostics_channel';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Keep watching broken edits only after a worker has owned the backend port.
const preload = new URL('./backend-watch.mjs', import.meta.url).href;
let hasListened = false;
channel('child_process').subscribe(({ process: child }) => {
  child.once('spawn', () => {
    if (!child.spawnargs.includes(preload)) return;
    const relay = (message) => {
      if (message?.channel !== 'nocobase:dev') return;
      // A restart reuses the same private port. Only a new dev run can select another one.
      if (message.type === 'EADDRINUSE') process.exit(1);
      if (message.type === 'ready') hasListened = true;
      if (process.connected) process.send(message);
    };
    child.on('message', relay);
    child.once('exit', (code, signal) => {
      child.off('message', relay);
      if (!child.killed) {
        console.error(
          `[dev] Application server exited unexpectedly on 127.0.0.1:${process.env.APP_SERVER_PORT} (code=${code}, signal=${signal}). ${hasListened ? 'Waiting for changes.' : 'Stopping dev.'}`,
        );
        if (!hasListened) process.exit(code || 1);
      }
      if (process.connected) process.send({ type: 'restart' });
    });
  });
});

const require = createRequire(path.join(process.cwd(), 'package.json'));
process.argv[1] = require.resolve('tsx/cli');
await import(pathToFileURL(process.argv[1]).href);
