// @vitest-environment node
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, expect, it, vi } from 'vitest';

import { monitorBackend } from '../../src/tools/scripts/dev/backend-monitor.mjs';
import { createDevConnectionProxy } from '../../src/tools/scripts/dev/connection-proxy.mjs';

const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const close of cleanup.splice(0).reverse()) await close();
});

async function unusedPort() {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as net.AddressInfo).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

it('stops dev without probing or writing to a process that takes the selected backend port', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'dev-app-'));
  const host = '127.0.0.1';
  const publicPort = await unusedPort();
  const rendezvous = http.createServer();
  const requests: string[] = [];
  const other = http.createServer((request, response) => {
    requests.push(request.url!);
    response.end('{"ok":true}');
  });
  cleanup.push(async () => {
    for (const server of [rendezvous, other]) {
      server.closeAllConnections();
      server.close();
    }
    await rm(root, { recursive: true, force: true });
  });
  rendezvous.listen(0, host);
  await once(rendezvous, 'listening');
  const rendezvousPort = (rendezvous.address() as net.AddressInfo).port;
  const cli = path.resolve(import.meta.dirname, '../..');
  await mkdir(path.join(root, 'server'));
  await symlink(
    path.join(cli, 'node_modules'),
    path.join(root, 'node_modules'),
    'junction',
  );
  await writeFile(
    path.join(root, 'package.json'),
    '{"type":"module","nocobase":{"templateKind":"test"}}',
  );
  await writeFile(path.join(root, 'config.yml'), '{}');
  await writeFile(path.join(root, 'tsconfig.server.json'), '{}');
  await writeFile(path.join(root, 'index.html'), '<div>Fixture</div>');
  await writeFile(
    path.join(root, 'vite.config.mjs'),
    "export default {cacheDir: './cache'};",
  );
  // Pause between port selection and listen, without relying on startup timing.
  await writeFile(
    path.join(root, 'server/standalone.ts'),
    `
    import { createServer } from 'node:http';
    const port = Number(process.env.APP_SERVER_PORT);
    await fetch('http://127.0.0.1:${rendezvousPort}/' + port);
    createServer().listen(port, '127.0.0.1');
  `,
  );
  const child = spawn(process.execPath, [path.join(cli, 'bin/run.js'), 'dev'], {
    cwd: root,
    env: {
      ...process.env,
      APP_BASE_PATH: '/',
      APP_SERVER_PORT: String(publicPort),
      NOCOBASE_STRICT_STARTUP: 'false',
      PROXY_TARGET_URL: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exited = once(child, 'close');
  cleanup.push(async () => {
    if (child.exitCode === null && child.signalCode === null)
      child.kill('SIGINT');
    await exited;
  });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => {
      output += chunk;
    });
  }
  const [request, resume] = (await Promise.race([
    once(rendezvous, 'request'),
    exited.then(() => {
      throw new Error(output);
    }),
  ])) as [http.IncomingMessage, http.ServerResponse];
  const backendPort = Number(request.url!.slice(1));
  other.listen(backendPort, host);
  await once(other, 'listening');
  const client = net.connect(publicPort, host);
  const closed = new Promise<void>((resolve) =>
    client.once('close', () => resolve()),
  );
  client.on('error', () => {});
  await once(client, 'connect');
  client.write(
    'POST /api/example HTTP/1.1\r\nHost: app.local\r\nContent-Length: 0\r\n\r\n',
  );
  resume.end();
  await expect(
    once(child, 'close', { signal: AbortSignal.timeout(5000) }),
  ).resolves.toEqual([1, null]);
  await closed;
  expect(output).toContain(
    `127.0.0.1:${backendPort} is already in use (EADDRINUSE)`,
  );
  expect(output).not.toContain('App dev server ready');
  expect(requests).toEqual([]);
  await expect(fetch(`http://${host}:${publicPort}/`)).rejects.toThrow();
}, 30000);

it('requires the worker to confirm each connection even after reporting ready', async () => {
  const failure = vi.fn();
  const backend = await monitorBackend(failure);
  cleanup.push(async () => backend.close());
  const control = net.connect(backend.pipe);
  await once(control, 'connect');
  control.write('ready\n');
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  cleanup.push(async () => server.close());
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort: (server.address() as net.AddressInfo).port,
    backend,
  });
  cleanup.push(proxy.close);
  const unconfirmed = net.connect(proxy.port, '127.0.0.1');
  cleanup.push(async () => unconfirmed.destroy());
  unconfirmed.write('must not leak');
  const [foreign] = (await once(server, 'connection')) as [net.Socket];
  cleanup.push(async () => foreign.destroy());
  foreign.resume();
  const client = net.connect(proxy.port, '127.0.0.1');
  cleanup.push(async () => client.destroy());
  client.write('payload');
  const [socket] = (await once(server, 'connection')) as [net.Socket];
  cleanup.push(async () => socket.destroy());
  const received = once(socket, 'data');
  control.write(`+${socket.remotePort}\n`);
  const [data] = (await received) as [Buffer];
  expect(data.toString()).toBe('payload');
  control.destroy();
  await vi.waitFor(() => expect(failure).toHaveBeenCalledOnce());
  expect(backend.ready).toBe(false);
  expect(foreign.bytesRead).toBe(0);
});

const trustedBackend = {
  ready: true,
  confirm: (_socket: net.Socket, forward: () => void) => forward(),
};

it('keeps a module fetch pending across backend downtime and forwards a POST exactly once', async () => {
  const targetPort = await unusedPort();
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort,
    backend: trustedBackend,
  });
  cleanup.push(proxy.close);
  const base = `http://127.0.0.1:${proxy.port}`;
  let received = 0;
  const start = async () => {
    const server = http.createServer(async (request, response) => {
      received++;
      let body = '';
      for await (const chunk of request) body += chunk;
      response.setHeader('connection', 'close');
      response.end(
        `${request.method} ${request.url} ${request.headers.host} ${body}`,
      );
    });
    await new Promise<void>((resolve) =>
      server.listen(targetPort, '127.0.0.1', resolve),
    );
    return async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    };
  };
  let settled = false;
  const pending = fetch(`${base}/main/packages/shared/src/index.ts?t=1`)
    .then((response) => response.text())
    .then((body) => {
      settled = true;
      return body;
    });
  await delay(150);
  expect(settled).toBe(false);
  const stop = await start();
  expect(await pending).toContain(
    `GET /main/packages/shared/src/index.ts?t=1 127.0.0.1:${proxy.port}`,
  );
  await stop();
  const post = fetch(`${base}/main/api/example`, {
    method: 'POST',
    body: 'payload',
  }).then((response) => response.text());
  await delay(150);
  cleanup.push(await start());
  expect(await post).toContain('payload');
  expect(received).toBe(2);
});

it('forwards upgraded connections without interpreting their bytes', async () => {
  const backend = http.createServer();
  backend.on('upgrade', (_request, socket, head) => {
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: fixture\r\n\r\n',
    );
    if (head.length) socket.write(head);
    socket.pipe(socket);
  });
  await new Promise<void>((resolve) => backend.listen(0, '127.0.0.1', resolve));
  cleanup.push(
    () => new Promise<void>((resolve) => backend.close(() => resolve())),
  );
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort: (backend.address() as net.AddressInfo).port,
    backend: trustedBackend,
  });
  cleanup.push(proxy.close);
  const socket = net.connect(proxy.port, '127.0.0.1');
  cleanup.push(async () => {
    socket.destroy();
  });
  const reply = new Promise<string>((resolve, reject) => {
    let data = '';
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      data += chunk;
      if (data.includes('hello')) resolve(data);
    });
  });
  socket.write(
    'GET /main/ws HTTP/1.1\r\nHost: app.local\r\nConnection: Upgrade\r\nUpgrade: fixture\r\n\r\nhello',
  );
  expect(await reply).toContain('101 Switching Protocols');
});

it('bounds backend downtime', async () => {
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort: await unusedPort(),
    backend: trustedBackend,
    connectTimeoutMs: 100,
    retryMs: 10,
  });
  cleanup.push(proxy.close);
  await expect(
    fetch(`http://127.0.0.1:${proxy.port}/main/client/index.ts`),
  ).rejects.toThrow();
});

it('does not replay a request after the backend has received it', async () => {
  let requests = 0;
  const backend = http.createServer((request) => {
    requests++;
    request.socket.destroy();
  });
  await new Promise<void>((resolve) => backend.listen(0, '127.0.0.1', resolve));
  cleanup.push(
    () => new Promise<void>((resolve) => backend.close(() => resolve())),
  );
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort: (backend.address() as net.AddressInfo).port,
    backend: trustedBackend,
  });
  cleanup.push(proxy.close);
  await expect(
    fetch(`http://127.0.0.1:${proxy.port}/api/write`, {
      method: 'POST',
      body: 'one mutation',
    }),
  ).rejects.toThrow();
  await delay(100);
  expect(requests).toBe(1);
});

it('drains a large response before closing the client connection', async () => {
  const body = 'export const value = 1;\n'.repeat(100_000);
  const backend = http.createServer((_request, response) => {
    response.setHeader('connection', 'close');
    response.end(body);
  });
  await new Promise<void>((resolve) => backend.listen(0, '127.0.0.1', resolve));
  cleanup.push(
    () => new Promise<void>((resolve) => backend.close(() => resolve())),
  );
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort: (backend.address() as net.AddressInfo).port,
    backend: trustedBackend,
  });
  cleanup.push(proxy.close);
  expect(
    await (await fetch(`http://127.0.0.1:${proxy.port}/module.js`)).text(),
  ).toBe(body);
});

it('closes pending connections when development stops', async () => {
  const proxy = await createDevConnectionProxy({
    host: '127.0.0.1',
    port: 0,
    targetPort: await unusedPort(),
    backend: trustedBackend,
  });
  const socket = net.connect(proxy.port, '127.0.0.1');
  socket.on('error', () => {});
  await new Promise<void>((resolve) => socket.once('connect', resolve));
  const closed = new Promise<void>((resolve) =>
    socket.once('close', () => resolve()),
  );
  await proxy.close();
  await closed;
});
