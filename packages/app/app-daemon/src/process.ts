import { randomBytes } from 'node:crypto';
import { fork } from 'node:child_process';
import { mkdir, open, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { withHomeLock } from './lock.js';
import { fileURLToPath } from 'node:url';
import { controlFile } from './control.js';
export { control } from './control.js';
import { AppDaemon } from './daemon.js';
import { loadIdentity, loadSettings, writePrivateJson } from './config.js';
import { connectMain } from './connection.js';

export { withHomeLock } from './lock.js';

export async function runForeground(home: string): Promise<void> {
  await withHomeLock(home, async () => {
    const settings = await loadSettings(home);
    if (settings.main.protocol === 'http:')
      console.warn(
        'Connecting to Main over HTTP. Registration tokens and node credentials are sent in plaintext. Use only on a trusted network.',
      );
    const identity = await loadIdentity(settings);
    const daemon = new AppDaemon(settings, identity);
    const token = randomBytes(32).toString('base64url');
    let stopping: Promise<void> | undefined;
    let finish: () => void = () => undefined;
    const done = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const stop = (): Promise<void> => (stopping ??= daemon.stop());
    const signal = (): void => {
      void stop().then(finish, finish);
    };
    const server = createServer((request, response) => {
      if (request.headers.authorization !== `Bearer ${token}`) {
        response.writeHead(403).end();
        return;
      }
      response.setHeader('Content-Type', 'application/json');
      if (request.method === 'GET' && request.url === '/status') {
        response.end(
          JSON.stringify({
            running: true,
            ...daemon.status(),
            update: daemon.updates.report(),
          }),
        );
      } else if (
        request.method === 'POST' &&
        (request.url === '/prepare-update' || request.url === '/report-update')
      ) {
        const action =
          request.url === '/prepare-update'
            ? daemon.updates.reserve()
            : daemon.updates.refresh();
        void action.then(
          (refusal) =>
            response.end(
              JSON.stringify({ running: true, ...daemon.status(), refusal }),
            ),
          () => response.writeHead(500).end(),
        );
      } else if (request.method === 'POST' && request.url === '/stop') {
        void stop().then(
          () =>
            response.end(
              JSON.stringify({ running: false, hostReady: false, port: null }),
              finish,
            ),
          () => response.writeHead(500).end(finish),
        );
      } else response.writeHead(404).end();
    });
    let disconnect: (() => void) | undefined;

    try {
      await daemon.start();
      process.once('SIGTERM', signal);
      process.once('SIGINT', signal);
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('Daemon control listener unavailable.');
      await writePrivateJson(controlFile(home), { port: address.port, token });
      disconnect = connectMain(daemon, settings, identity);
      const status = daemon.status();
      if (status.hostReady)
        console.info(`App Host ready on port ${status.port}.`);
      else
        console.info(
          'Daemon is reporting the App Host startup failure to Main.',
        );
      if (process.send) process.send('ready');
      await done;
    } finally {
      process.off('SIGTERM', signal);
      process.off('SIGINT', signal);
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(controlFile(home), { force: true });

      try {
        await stop();
      } finally {
        disconnect?.();
      }
    }
  });
}

export async function runBackground(
  home: string,
  entry: string,
): Promise<void> {
  await mkdir(path.join(home, 'logs'), { recursive: true, mode: 0o700 });
  const log = await open(path.join(home, 'logs', 'daemon.log'), 'a', 0o600);
  try {
    const child = fork(fileURLToPath(entry), ['start', '--foreground'], {
      detached: true,
      stdio: ['ignore', log.fd, log.fd, 'ipc'],
    });
    await new Promise<void>((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', () =>
        reject(new Error('Daemon startup failed. See nocobase-daemon logs.')),
      );
      child.once('message', (message) => {
        if (message !== 'ready') return;
        child.disconnect();
        child.unref();
        resolve();
      });
    });
  } finally {
    await log.close();
  }
}
