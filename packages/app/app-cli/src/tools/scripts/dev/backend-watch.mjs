import { tracingChannel } from 'node:diagnostics_channel';
import { errorMonitor, once } from 'node:events';
import net from 'node:net';
import { isMainThread } from 'node:worker_threads';

// Preloaded in the application itself. tsx watch survives its child's exit,
// so the watcher PID and a successful HTTP probe cannot establish ownership.
const pipe = process.env.NOCOBASE_DEV_BACKEND_PIPE;
delete process.env.NOCOBASE_DEV_BACKEND_PIPE;
if (pipe && isMainThread) {
  const control = net.connect(pipe);
  await once(control, 'connect');
  control.unref();
  control.on('error', () => control.destroy());
  const port = Number(process.env.APP_SERVER_PORT);
  const listen = tracingChannel('net.server.listen');
  listen.asyncStart.subscribe(({ server, options }) => {
    if (Number(options.port) !== port) return;
    server.once(errorMonitor, (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(
          `[dev] Backend port 127.0.0.1:${port} is already in use (EADDRINUSE). Stop the conflicting process and restart dev.`,
        );
      }
    });
    server.once('listening', () => {
      if (server.address()?.address !== '127.0.0.1') return;
      control.write('ready\n');
      server.on('connection', (socket) => {
        const peer = socket.remotePort;
        control.write(`+${peer}\n`);
        socket.once('close', () => control.write(`-${peer}\n`));
      });
    });
  });

  // tsx uses SIGTERM to replace the worker. Preserve the application's
  // shutdown handlers and the default exit when none have been installed.
  process.once('SIGTERM', () => {
    control.end('restarting\n');
    if (process.listenerCount('SIGTERM') === 0) process.exit(0);
  });
}
