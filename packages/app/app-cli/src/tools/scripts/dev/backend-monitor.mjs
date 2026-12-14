import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, rmdirSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';

// The watched application opens a fresh control connection on each run.
// Even after 'ready', a crash can hand the port to another application
// before we observe EOF. Match both ends of each TCP connection before
// sending any bytes, including the first health check.
export async function monitorBackend(onFailure) {
  const directory =
    process.platform === 'win32'
      ? undefined
      : mkdtempSync(path.join(tmpdir(), 'nb-dev-'));
  const pipe = directory
    ? path.join(directory, 'server')
    : `\\\\.\\pipe\\nb-${randomBytes(16).toString('hex')}`;
  let current;
  const server = net.createServer((control) => {
    if (current) return control.destroy();
    const accepted = new Set();
    const pending = new Map();
    const worker = { control, accepted, pending, ready: false };
    current = worker;
    let restarting = false;
    const lines = createInterface({ input: control });
    lines.on('error', () => control.destroy());
    lines.on('line', (line) => {
      if (line === 'ready') {
        worker.ready = true;
      } else if (line === 'restarting') {
        restarting = true;
        worker.ready = false;
      } else {
        const port = Number(line.slice(1));
        if (line.startsWith('+')) {
          accepted.add(port);
          if (worker.ready) pending.get(port)?.();
          pending.delete(port);
        } else {
          accepted.delete(port);
        }
      }
    });
    control.on('close', () => {
      if (current !== worker) return;
      current = undefined;
      if (!restarting && server.listening) onFailure();
    });
  });
  try {
    server.listen(pipe);
    await once(server, 'listening');
  } catch (error) {
    if (directory) rmdirSync(directory);
    throw error;
  }
  return {
    pipe,
    get ready() {
      return current?.ready === true;
    },
    confirm(socket, forward) {
      const worker = current;
      if (!worker?.ready) return socket.destroy();
      const port = socket.localPort;
      if (worker.accepted.has(port)) return forward();
      worker.pending.set(port, forward);
      socket.once('close', () => worker.pending.delete(port));
    },
    close() {
      server.close();
      if (directory) rmdirSync(directory);
      current?.control.destroy();
    },
  };
}
