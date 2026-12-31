import { tracingChannel } from 'node:diagnostics_channel';
import { errorMonitor } from 'node:events';
import { isMainThread } from 'node:worker_threads';

// Preloaded only in the watched application. Never claim readiness for
// another listener a plugin might start in the same process.
if (isMainThread) {
  if (!process.send) throw new Error('[dev] Missing backend IPC channel.');
  const port = Number(process.env.APP_SERVER_PORT);
  const report = (type, peer) => {
    if (process.connected)
      process.send({ channel: 'nocobase:dev', type, port: peer });
  };
  tracingChannel('net.server.listen').asyncStart.subscribe(
    ({ server, options }) => {
      if (Number(options.port) !== port) return;
      server.once(errorMonitor, (error) => {
        if (error.code === 'EADDRINUSE') {
          console.error(
            `[dev] Backend port 127.0.0.1:${port} is already in use (EADDRINUSE). Check the listener and restart dev to select a free port.`,
          );
          report('EADDRINUSE');
        }
      });
      server.once('listening', () => {
        if (server.address()?.address !== '127.0.0.1') return;
        report('ready');
        server.on('connection', (socket) => {
          const peer = socket.remotePort;
          report('accepted', peer);
          socket.once('close', () => report('closed', peer));
        });
      });
    },
  );
}
