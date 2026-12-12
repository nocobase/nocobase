import http, {
  Agent,
  createServer,
  request as httpRequest,
  type Server,
  type IncomingMessage,
} from 'node:http';
import https from 'node:https';
import { getCACertificates, setDefaultCACertificates } from 'node:tls';
import { once } from 'node:events';
import { gzipSync, gunzipSync } from 'node:zlib';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AddressInfo, LookupFunction } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { objectProvider } from '@nocobase/config/providers/object';
import { Application } from '../src/application/index.js';
import { defineServerPlugins } from '../src/plugins/index.js';
import { AppConfig, createAppPaths } from '../src/config/index.js';
import {
  defineAppRuntime,
  startApplicationInScope,
} from '../src/runtime/index.js';
import {
  defineStandaloneServer,
  startNodeAppServer,
  shutdownNodeAppServer,
  type NodeServerProxyOptions,
  type StandaloneServer,
} from '../src/node/index.js';

const servers: Server[] = [];
const apps: StandaloneServer[] = [];
const directories: string[] = [];
const tlsFixture = (name: string) =>
  readFileSync(
    new URL(`./fixtures/proxy-tls/${name}.pem`, import.meta.url),
    'utf8',
  );

afterEach(async () => {
  for (const app of apps.splice(0)) await app.close();
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    if (server.listening)
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
  }
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('standalone proxy', () => {
  it.each(['https', 'wss'] as const)(
    'forwards %s directly with a trusted certificate and closes its TLS connection on shutdown',
    async (transport) => {
      let intercepted = 0;
      const environmentProxy = createServer();
      environmentProxy.on('connect', (_request, socket) => {
        intercepted++;
        socket.destroy();
      });
      const environmentProxyUrl = await listen(environmentProxy);
      let received: IncomingMessage | undefined;
      const upstream = https.createServer(
        { key: tlsFixture('server-key'), cert: tlsFixture('server-cert') },
        (req, res) => {
          received = req;
          res.setHeader('set-cookie', 'session=child; Path=/crm/');
          res.end('secure child');
        },
      );
      upstream.on('upgrade', (req, socket) => {
        received = req;
        socket.write(
          'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
        );
        socket.on('data', (chunk) => socket.write(chunk));
      });
      const target = await listen(upstream);
      target.protocol = 'https:';
      const previousCertificates = getCACertificates();
      const previousAgent = https.globalAgent;
      const environmentAgent = new https.Agent({
        proxyEnv: { HTTPS_PROXY: environmentProxyUrl.href, NO_PROXY: '' },
      });
      setDefaultCACertificates([...previousCertificates, tlsFixture('ca')]);
      https.globalAgent = environmentAgent;
      try {
        const { app, server, url } = await startProxy(() => target);
        const connected = once(upstream, 'secureConnection');
        if (transport === 'https') {
          const response = await app.fetch(
            new Request(`${url}/crm/?q=1`, {
              headers: { cookie: 'session=demo', origin: url },
            }),
          );
          expect(response.status).toBe(200);
          expect(await response.text()).toBe('secure child');
          expect(response.headers.getSetCookie()).toEqual([
            'session=child; Path=/crm/',
          ]);
        } else {
          const response = await upgrade(url, '/crm/?q=1', url);
          expect(response.status).toBe(101);
          const echoed = once(response.socket!, 'data');
          response.socket!.write('secure ping');
          expect(String((await echoed)[0])).toBe('secure ping');
        }
        expect(received?.url).toBe('/crm/?q=1');
        expect(received?.headers).toMatchObject({
          host: new URL(url).host,
          'x-forwarded-host': new URL(url).host,
          cookie: 'session=demo',
          origin: url,
        });
        expect(intercepted).toBe(0);
        // The global HTTPS agent still uses the environment proxy for other callers.
        await expect(
          new Promise((resolve, reject) => {
            https.get(target, resolve).once('error', reject);
          }),
        ).rejects.toThrow();
        expect(intercepted).toBe(1);

        const [socket] = await connected;
        expect(socket.destroyed).toBe(false);
        const closed = once(socket, 'close');
        await shutdownNodeAppServer(app, server, 'SIGTERM', {
          httpDrainTimeoutMs: 100,
          forceExitTimeoutMs: 1000,
        });
        await closed;
        expect(socket.destroyed).toBe(true);
      } finally {
        https.globalAgent = previousAgent;
        environmentAgent.destroy();
        setDefaultCACertificates(previousCertificates);
      }
    },
  );

  it.each([
    ['https', 'untrusted'],
    ['wss', 'untrusted'],
    ['https', 'wrong hostname'],
    ['wss', 'wrong hostname'],
  ] as const)(
    'rejects %s upstream certificates with %s',
    async (transport, failure) => {
      const received = vi.fn(
        (_req: IncomingMessage, res: http.ServerResponse) => res.end('unsafe'),
      );
      const upgraded = vi.fn(
        (_req: IncomingMessage, socket: import('node:stream').Duplex) =>
          socket.end(),
      );
      const upstream = https.createServer(
        {
          key: tlsFixture('server-key'),
          cert: tlsFixture(
            failure === 'untrusted' ? 'server-cert' : 'wrong-host-cert',
          ),
        },
        received,
      );
      upstream.on('upgrade', upgraded);
      const target = await listen(upstream);
      target.protocol = 'https:';
      const previousCertificates = getCACertificates();
      if (failure === 'wrong hostname') {
        setDefaultCACertificates([...previousCertificates, tlsFixture('ca')]);
      }
      try {
        // Confirm the fixture fails for the intended TLS reason, not connectivity.
        await expect(
          new Promise((resolve, reject) => {
            https.get(target, { agent: false }, resolve).once('error', reject);
          }),
        ).rejects.toMatchObject({
          code:
            failure === 'untrusted'
              ? 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'
              : 'ERR_TLS_CERT_ALTNAME_INVALID',
        });
        const { app, url } = await startProxy(() => target);
        const response =
          transport === 'https'
            ? await app.fetch(new Request(`${url}/crm/`))
            : await upgrade(url, '/crm/ws', url);
        expect(response.status).toBe(transport === 'https' ? 502 : 503);
        expect(received).not.toHaveBeenCalled();
        expect(upgraded).not.toHaveBeenCalled();
      } finally {
        setDefaultCACertificates(previousCertificates);
      }
    },
  );

  it.each(['http', 'websocket'] as const)(
    'forwards %s directly when the global agent uses an environment proxy',
    async (transport) => {
      let intercepted = 0;
      const environmentProxy = await listen(
        createServer((_req, res) => {
          intercepted++;
          res.end('environment proxy');
        }),
      );
      let received: IncomingMessage | undefined;
      const upstream = createServer((req, res) => {
        received = req;
        res.setHeader('set-cookie', 'session=child; Path=/crm/');
        res.end('child');
      });
      upstream.on('upgrade', (req, socket) => {
        received = req;
        socket.end(
          'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
        );
      });
      const target = await listen(upstream);
      const { app, url } = await startProxy(() => target);
      const previousAgent = http.globalAgent;
      const environmentAgent = new Agent({
        proxyEnv: { HTTP_PROXY: environmentProxy.href, NO_PROXY: '' },
      });
      http.globalAgent = environmentAgent;
      try {
        if (transport === 'http') {
          const response = await app.fetch(
            new Request(`${url}/crm/?q=1`, {
              headers: { cookie: 'session=demo', origin: url },
            }),
          );
          expect(response.status).toBe(200);
          expect(await response.text()).toBe('child');
          expect(response.headers.getSetCookie()).toEqual([
            'session=child; Path=/crm/',
          ]);
        } else {
          const response = await upgrade(url, '/crm/?q=1', url);
          response.socket?.destroy();
          expect(response.status).toBe(101);
        }
        expect(received?.url).toBe('/crm/?q=1');
        expect(received?.headers).toMatchObject({
          host: new URL(url).host,
          'x-forwarded-host': new URL(url).host,
          cookie: 'session=demo',
          origin: url,
        });
        expect(intercepted).toBe(0);
        // Ordinary outbound requests must still use the configured global agent.
        const body = await new Promise<string>((resolve, reject) => {
          const req = http.get(target, (res) => {
            let text = '';
            res.on('data', (chunk) => {
              text += String(chunk);
            });
            res.on('end', () => resolve(text));
          });
          req.on('error', reject);
        });
        expect(body).toBe('environment proxy');
        expect(intercepted).toBe(1);
      } finally {
        http.globalAgent = previousAgent;
        environmentAgent.destroy();
      }
    },
  );

  it('resolves each request to its own upstream without sharing mutable routing state', async () => {
    const one = await listen(
      createServer((req, res) => res.end(`one:${req.url}`)),
    );
    const two = await listen(
      createServer((req, res) => res.end(`two:${req.url}`)),
    );
    const { url } = await startProxy((request) =>
      new URL(request.url).pathname.startsWith('/two/') ? two : one,
    );
    const results = await Promise.all(
      ['/one/a?x=1', '/two/b', '/one/c', '/two/d'].map(async (path) =>
        (await fetch(url + path)).text(),
      ),
    );
    expect(results).toEqual([
      'one:/one/a?x=1',
      'two:/two/b',
      'one:/one/c',
      'two:/two/d',
    ]);
  });

  it('prepares only upstream HTTP and WebSocket headers after resolving the target', async () => {
    const upstream = createServer((req, res) =>
      res.end(req.headers.cookie ?? 'no cookie'),
    );
    upstream.on('upgrade', (req, socket) => {
      socket.end(
        'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n' +
          `X-Upstream-Cookie: ${req.headers.cookie}\r\n\r\n`,
      );
    });
    const target = await listen(upstream);
    const { url } = await startProxy(
      (request) => {
        expect(request.headers.get('cookie')).toBe('session=demo');
        return target;
      },
      async (headers) => {
        await Promise.resolve();
        headers.set('cookie', 'tenant=demo');
      },
    );
    const response = await fetch(url + '/crm/', {
      headers: { cookie: 'session=demo' },
    });
    expect(await response.text()).toBe('tenant=demo');
    const upgraded = await upgrade(url, '/crm/ws', url);
    upgraded.socket?.destroy();
    expect(upgraded.status).toBe(101);
    expect(upgraded.headers['x-upstream-cookie']).toBe('tenant=demo');
  });

  it('resolves each WebSocket upgrade to its own upstream from the original path and query', async () => {
    const accept = (name: string) => {
      const upstream = createServer();
      upstream.on('upgrade', (req, socket) => {
        socket.end(
          `HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Protocol: ${name}\r\nX-Upstream-Url: ${req.url}\r\n\r\n`,
        );
      });
      return upstream;
    };
    const one = await listen(accept('one'));
    const two = await listen(accept('two'));
    const seen: string[] = [];
    const { url } = await startProxy((request) => {
      const { pathname, search } = new URL(request.url);
      seen.push(pathname + search);
      return pathname.startsWith('/two/') ? two : one;
    });
    const [first, second] = await Promise.all([
      upgrade(url, '/one/ws?channel=1', url),
      upgrade(url, '/two/ws?channel=2', url),
    ]);
    first.socket?.destroy();
    second.socket?.destroy();
    expect([
      first.status,
      first.protocol,
      first.headers['x-upstream-url'],
    ]).toEqual([101, 'one', '/one/ws?channel=1']);
    expect([
      second.status,
      second.protocol,
      second.headers['x-upstream-url'],
    ]).toEqual([101, 'two', '/two/ws?channel=2']);
    expect(seen.sort()).toEqual(['/one/ws?channel=1', '/two/ws?channel=2']);
  });

  it('routes before the app mount and preserves bodies, public headers, cookies and redirects', async () => {
    const upstream = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      res.setHeader('set-cookie', ['a=1; Path=/crm/', 'b=2; Path=/crm/']);
      if (req.url === '/crm/redirect') {
        res.writeHead(302, { location: '/crm/login' });
        res.end();
        return;
      }
      res.setHeader('connection', 'keep-alive, x-upstream-private');
      res.setHeader('x-upstream-private', 'remove');
      res.end(
        JSON.stringify({
          url: req.url,
          method: req.method,
          headers: req.headers,
          body: Buffer.concat(chunks).toString(),
        }),
      );
    });
    const target = await listen(upstream);
    const { app, url } = await startProxy(() => target);
    for (const pathname of ['/hub', '/hub/', '/hub/status']) {
      expect(await (await fetch(`${url}${pathname}`)).text()).toBe('hub');
    }
    expect((await fetch(`${url}/hub/missing`)).status).toBe(404);
    for (const pathname of ['/crm/orders?a=1&a=2', '/hubble', '/']) {
      const response = await app.fetch(
        new Request(`${url}${pathname}`, {
          method: 'POST',
          body: 'payload',
          headers: {
            origin: url,
            cookie: 'a=1',
            authorization: 'Bearer demo',
            'x-forwarded-proto': 'https',
            connection: 'keep-alive, x-client-private',
            'x-client-private': 'remove',
          },
        }),
      );
      expect(response.headers.getSetCookie()).toEqual([
        'a=1; Path=/crm/',
        'b=2; Path=/crm/',
      ]);
      expect(response.headers.has('x-upstream-private')).toBe(false);
      const value = await response.json();
      expect(value).toMatchObject({
        url: pathname,
        method: 'POST',
        body: 'payload',
        headers: {
          host: new URL(url).host,
          origin: url,
          cookie: 'a=1',
          authorization: 'Bearer demo',
          'x-forwarded-proto': 'https',
        },
      });
      expect(value.headers['x-client-private']).toBeUndefined();
    }
    const redirect = await app.fetch(new Request(`${url}/crm/redirect`));
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('location')).toBe('/crm/login');
  });

  it('returns retryable responses across unavailable targets and connection failures, then recovers', async () => {
    let target: URL | null = null;
    const { url } = await startProxy(() => target);
    const unavailable = await fetch(`${url}/crm/`);
    expect(unavailable.status).toBe(503);
    expect(unavailable.headers.get('retry-after')).toBe('2');
    expect(unavailable.headers.get('cache-control')).toBe('no-store');
    target = await listen(createServer((_req, res) => res.end('first')));
    expect(await (await fetch(`${url}/crm/`)).text()).toBe('first');
    const second = createServer((_req, res) => res.end('second'));
    target = await listen(second);
    expect(await (await fetch(`${url}/crm/`)).text()).toBe('second');
    await new Promise<void>((resolve) => second.close(() => resolve()));
    const failed = await fetch(`${url}/crm/`);
    expect(failed.status).toBe(503);
    expect(failed.headers.get('retry-after')).toBe('2');
    target = await listen(createServer((_req, res) => res.end('recovered')));
    expect(await (await fetch(`${url}/crm/`)).text()).toBe('recovered');
    expect(await (await fetch(`${url}/hub/status`)).text()).toBe('hub');
  });

  it('streams responses, propagates cancellation and preserves encoded response bytes', async () => {
    let streamClosed = false;
    const upstream = createServer((req, res) => {
      if (req.url === '/crm/gzip') {
        const bytes = gzipSync('compressed download');
        res.writeHead(200, {
          'content-encoding': 'gzip',
          'content-length': bytes.length,
        });
        res.end(bytes);
        return;
      }
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.write('data: first\n\n');
      res.once('close', () => {
        streamClosed = true;
      });
    });
    const target = await listen(upstream);
    const { app, url } = await startProxy(() => target);
    const response = await fetch(`${url}/crm/events`);
    const reader = response.body!.getReader();
    const first = await reader.read();
    expect(new TextDecoder().decode(first.value)).toBe('data: first\n\n');
    await reader.cancel();
    await vi.waitFor(() => expect(streamClosed).toBe(true));
    const download = await app.fetch(new Request(`${url}/crm/gzip`));
    expect(download.headers.get('content-encoding')).toBe('gzip');
    expect(
      gunzipSync(Buffer.from(await download.arrayBuffer())).toString(),
    ).toBe('compressed download');
  });

  it('preserves empty responses and handles invalid upstream status codes without crashing', async () => {
    const target = await listen(
      createServer((req, res) => {
        res.statusCode = Number(req.url?.slice(1)) || 200;
        res.end();
      }),
    );
    const { app, url } = await startProxy(() => target);
    for (const status of [204, 205, 304]) {
      const response = await app.fetch(new Request(`${url}/${status}`));
      expect(response.status).toBe(status);
      expect(response.body).toBeNull();
    }
    const head = await app.fetch(new Request(`${url}/200`, { method: 'HEAD' }));
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    expect((await fetch(`${url}/600`)).status).toBe(502);
    expect(await (await fetch(`${url}/hub/status`)).text()).toBe('hub');
  });

  it('rejects an unexpected HTTP upgrade and closes its upstream connection', async () => {
    let upstreamClosed = false;
    const target = await listen(
      createServer((req, res) => {
        req.socket.once('close', () => {
          upstreamClosed = true;
        });
        res.writeHead(101, { connection: 'Upgrade', upgrade: 'websocket' });
        res.end();
      }),
    );
    const { url } = await startProxy(() => target);
    const response = await fetch(`${url}/crm/`, {
      signal: AbortSignal.timeout(1000),
    });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: 'Upstream server is unavailable.',
    });
    await vi.waitFor(() => expect(upstreamClosed).toBe(true));
    expect(await (await fetch(`${url}/hub/status`)).text()).toBe('hub');
  });

  it('uses the same routing for WebSocket upgrades and keeps upstream handshake decisions', async () => {
    const upstream = createServer();
    let received: IncomingMessage | undefined;
    upstream.on('upgrade', (req, socket, head) => {
      received = req;
      if (req.headers.origin !== 'https://apps.example.com') {
        socket.end(
          'HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n',
        );
        return;
      }
      socket.write(
        'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Protocol: test\r\n\r\n',
      );
      if (head.length) socket.write(head);
      socket.pipe(socket);
    });
    const target = await listen(upstream);
    const { app, server, url } = await startProxy(() => target);
    const local = new WebSocket(`${url}/hub/ws`);
    await once(local, 'open');
    const localMessage = once(local, 'message');
    local.send('hello');
    expect((await localMessage)[0].data).toBe('hub:hello');
    local.close();
    await once(local, 'close');

    const rejected = await upgrade(
      url,
      '/crm/ws',
      'https://foreign.example.com',
    );
    expect(rejected.status).toBe(403);
    const accepted = await upgrade(
      url,
      '/crm/ws?channel=1',
      'https://apps.example.com',
    );
    expect(accepted.status).toBe(101);
    expect(accepted.protocol).toBe('test');
    expect(received?.url).toBe('/crm/ws?channel=1');
    expect(received?.headers).toMatchObject({
      host: new URL(url).host,
      origin: 'https://apps.example.com',
      cookie: 'session=demo',
      'x-forwarded-proto': 'https',
    });
    expect(accepted.socket).toBeDefined();
    const data = once(accepted.socket!, 'data');
    accepted.socket!.write('tunnel');
    expect((await data)[0].toString()).toBe('tunnel');
    const closed = once(accepted.socket!, 'close');
    await shutdownNodeAppServer(app, server, 'SIGTERM', {
      httpDrainTimeoutMs: 100,
      forceExitTimeoutMs: 1000,
    });
    await closed;
    expect(server.listening).toBe(false);
  });

  it('returns retryable 503 for unavailable WebSocket targets without falling through to the local handler', async () => {
    let target: URL | null = null;
    const { url } = await startProxy(() => target);
    const unavailable = await upgrade(url, '/crm/ws', url);
    expect(unavailable.status).toBe(503);
    expect(unavailable.headers['retry-after']).toBe('2');
    const upstream = createServer();
    target = await listen(upstream);
    await new Promise<void>((resolve) => upstream.close(() => resolve()));
    const failed = await upgrade(url, '/crm/ws', url);
    expect(failed.status).toBe(503);
    expect(failed.headers['retry-after']).toBe('2');
  });

  it.each(['http', 'websocket'] as const)(
    'connects %s to the address the lookup hook chose while keeping the target name in the request',
    async (transport) => {
      let received: IncomingMessage | undefined;
      const upstream = createServer((req, res) => {
        received = req;
        res.end('child');
      });
      upstream.on('upgrade', (req, socket) => {
        received = req;
        socket.end(
          'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
        );
      });
      const address = await listen(upstream);
      // The name resolves only through the hook's answer, which the test controls.
      const target = new URL(`http://proxy-target.invalid:${address.port}`);
      const lookup = vi.fn(fixedLookup('127.0.0.1'));
      const { app, url } = await startProxy(
        () => target,
        undefined,
        () => lookup,
      );
      if (transport === 'http') {
        const response = await app.fetch(new Request(`${url}/crm/?q=1`));
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('child');
      } else {
        const response = await upgrade(url, '/crm/?q=1', url);
        response.socket?.destroy();
        expect(response.status).toBe(101);
      }
      expect(lookup).toHaveBeenCalledWith(
        'proxy-target.invalid',
        expect.anything(),
        expect.any(Function),
      );
      expect(received?.url).toBe('/crm/?q=1');
      expect(received?.headers.host).toBe(target.host);
    },
  );

  it.each([
    ['https', 'localhost'],
    ['wss', 'localhost'],
    ['https', 'proxy-target.invalid'],
    ['wss', 'proxy-target.invalid'],
  ] as const)(
    'sends %s to the address the lookup hook chose with %s as SNI and certificate name',
    async (transport, hostname) => {
      let received: IncomingMessage | undefined;
      // Recorded during the handshake, so it is seen even when the client then rejects the certificate.
      const servernames: string[] = [];
      const upstream = https.createServer(
        {
          key: tlsFixture('server-key'),
          cert: tlsFixture('server-cert'),
          SNICallback: (servername, callback) => {
            servernames.push(servername);
            callback(null);
          },
        },
        (req, res) => {
          received = req;
          res.end('secure child');
        },
      );
      upstream.on('upgrade', (req, socket) => {
        received = req;
        socket.end(
          'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
        );
      });
      const address = await listen(upstream);
      const target = new URL(`https://${hostname}:${address.port}`);
      const lookup = vi.fn(fixedLookup('127.0.0.1'));
      // The certificate names localhost and 127.0.0.1: verifying against the connected IP would accept both names.
      const trusted = hostname === 'localhost';
      const previousCertificates = getCACertificates();
      setDefaultCACertificates([...previousCertificates, tlsFixture('ca')]);
      try {
        const { app, url } = await startProxy(
          () => target,
          undefined,
          () => lookup,
        );
        if (transport === 'https') {
          const response = await app.fetch(new Request(`${url}/crm/`));
          expect(response.status).toBe(trusted ? 200 : 502);
          if (trusted) expect(await response.text()).toBe('secure child');
        } else {
          const response = await upgrade(url, '/crm/ws', url);
          response.socket?.destroy();
          expect(response.status).toBe(trusted ? 101 : 503);
        }
        expect(lookup).toHaveBeenCalledWith(
          hostname,
          expect.anything(),
          expect.any(Function),
        );
        expect(servernames).toEqual([hostname]);
        if (trusted) expect(received?.headers.host).toBe(target.host);
        else expect(received).toBeUndefined();
      } finally {
        setDefaultCACertificates(previousCertificates);
      }
    },
  );

  it.each([
    ['https', 'server-cert', true],
    ['wss', 'server-cert', true],
    ['https', 'wrong-host-cert', false],
    ['wss', 'wrong-host-cert', false],
  ] as const)(
    'verifies %s against the upstream name, not the entry name, when the lookup hook chose the address (%s)',
    async (transport, certificate, trusted) => {
      // The upstream is localhost; the browser reached the proxy as wrong.example.invalid. `server-cert` names only the
      // upstream and `wrong-host-cert` only the entry, both signed by the trusted test CA.
      const entry = 'wrong.example.invalid';
      let received: IncomingMessage | undefined;
      const servernames: string[] = [];
      const upstream = https.createServer(
        {
          key: tlsFixture('server-key'),
          cert: tlsFixture(certificate),
          SNICallback: (servername, callback) => {
            servernames.push(servername);
            callback(null);
          },
        },
        (req, res) => {
          received = req;
          res.end('secure child');
        },
      );
      upstream.on('upgrade', (req, socket) => {
        received = req;
        socket.end(
          'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
        );
      });
      const address = await listen(upstream);
      const target = new URL(`https://localhost:${address.port}`);
      const previousCertificates = getCACertificates();
      setDefaultCACertificates([...previousCertificates, tlsFixture('ca')]);
      try {
        const { app, url } = await startProxy(
          () => target,
          undefined,
          () => fixedLookup('127.0.0.1'),
        );
        if (transport === 'https') {
          const response = await app.fetch(new Request(`http://${entry}/crm/`));
          expect(response.status).toBe(trusted ? 200 : 502);
        } else {
          const response = await upgrade(url, '/crm/ws', url, entry);
          response.socket?.destroy();
          expect(response.status).toBe(trusted ? 101 : 503);
        }
        expect(servernames).toEqual(['localhost']);
        if (trusted)
          expect(received?.headers).toMatchObject({
            host: target.host,
            'x-forwarded-host': entry,
          });
        else expect(received).toBeUndefined();
      } finally {
        setDefaultCACertificates(previousCertificates);
      }
    },
  );

  it.each(['http', 'websocket'] as const)(
    'never connects %s when the lookup hook refuses the address',
    async (transport) => {
      const received = vi.fn(
        (_req: IncomingMessage, res: http.ServerResponse) => res.end('unsafe'),
      );
      const upstream = createServer(received);
      const upgraded = vi.fn(
        (_req: IncomingMessage, socket: import('node:stream').Duplex) =>
          socket.end(),
      );
      upstream.on('upgrade', upgraded);
      const address = await listen(upstream);
      const target = new URL(`http://localhost:${address.port}`);
      const refuse: LookupFunction = (_hostname, _options, callback) =>
        callback(
          Object.assign(new Error('Address refused.'), { code: 'EACCES' }),
          '',
          4,
        );
      const { app, url } = await startProxy(
        () => target,
        undefined,
        () => refuse,
      );
      const status =
        transport === 'http'
          ? (await app.fetch(new Request(`${url}/crm/`))).status
          : (await upgrade(url, '/crm/ws', url)).status;
      expect(status).toBe(transport === 'http' ? 502 : 503);
      expect(received).not.toHaveBeenCalled();
      expect(upgraded).not.toHaveBeenCalled();
    },
  );

  it('keeps connections made with a lookup hook apart from connections made without one', async () => {
    const upstream = createServer((_req, res) => res.end('child'));
    const address = await listen(upstream);
    const target = new URL(`http://localhost:${address.port}`);
    const lookup = vi.fn(fixedLookup('127.0.0.1'));
    const { app, url } = await startProxy(
      () => target,
      undefined,
      (_target, request) =>
        new URL(request.url).pathname.startsWith('/checked/')
          ? lookup
          : undefined,
    );
    for (const pathname of ['/open/', '/checked/', '/open/', '/checked/']) {
      const response = await app.fetch(new Request(`${url}${pathname}`));
      expect(await response.text()).toBe('child');
    }
    // The first checked request opened its own connection; the second reused it.
    expect(lookup).toHaveBeenCalledTimes(1);
  });
});

function fixedLookup(address: string): LookupFunction {
  return (_hostname, options, callback) => {
    if (options.all) {
      (
        callback as unknown as (
          error: null,
          addresses: { address: string; family: number }[],
        ) => void
      )(null, [{ address, family: 4 }]);
    } else {
      callback(null, address, 4);
    }
  };
}

async function startProxy(
  target: (request: Request) => URL | null,
  prepareHeaders?: NodeServerProxyOptions['prepareHeaders'],
  lookup?: NodeServerProxyOptions['lookup'],
) {
  const directory = mkdtempSync(path.join(tmpdir(), 'nocobase-proxy-'));
  directories.push(directory);
  const definition = defineStandaloneServer({
    rootDir: directory,
    appRuntime: defineAppRuntime({
      createAppConfig: () => new AppConfig(),
      plugins: defineServerPlugins([]),
      serviceProviders: [],
      routes: [],
    }),
    createServer: async (scope) => {
      const config = new AppConfig();
      config.load(
        objectProvider({ app: { name: 'hub', publicBasePath: '/hub' } }),
      );
      await config.loadAll();
      const app = new Application({
        config,
        paths: createAppPaths({ rootDir: directory }),
        websocket: () => () => ({
          onMessage: (event, socket) =>
            socket.send(`hub:${String(event.data)}`),
        }),
      });
      app.addRoutes({
        scope: 'root',
        createRouter: () => {
          const router = new Hono();
          router.get('/', (context) => context.text('hub'));
          router.get('/status', (context) => context.text('hub'));
          return router;
        },
      });
      return startApplicationInScope(scope, app);
    },
    proxy: ({ application }) => ({
      match: (pathname) =>
        pathname !== application.publicBasePath &&
        !pathname.startsWith(`${application.publicBasePath}/`),
      target,
      prepareHeaders,
      lookup,
    }),
  });
  const app = await definition.create();
  apps.push(app);
  const server = await startNodeAppServer(app, {
    hostname: '127.0.0.1',
    port: 0,
    registerProcessSignals: false,
  });
  servers.push(server);
  return {
    app,
    server,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  };
}

async function listen(server: Server): Promise<URL> {
  servers.push(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return new URL(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
}

function upgrade(
  origin: string,
  pathname: string,
  browserOrigin: string,
  host?: string,
): Promise<{
  status: number;
  headers: IncomingMessage['headers'];
  socket?: import('node:stream').Duplex;
  protocol?: string;
}> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(new URL(pathname, origin), {
      agent: false,
      headers: {
        ...(host ? { host } : {}),
        connection: 'Upgrade',
        upgrade: 'websocket',
        'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==',
        'sec-websocket-version': '13',
        'sec-websocket-protocol': 'test',
        origin: browserOrigin,
        cookie: 'session=demo',
        'x-forwarded-proto': 'https',
      },
    });
    req.once('error', reject);
    req.once('response', (res) => {
      res.resume();
      resolve({ status: res.statusCode!, headers: res.headers });
    });
    req.once('upgrade', (res, socket) =>
      resolve({
        status: res.statusCode!,
        headers: res.headers,
        socket,
        protocol: res.headers['sec-websocket-protocol'] as string,
      }),
    );
    req.end();
  });
}
