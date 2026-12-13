import { createECDH, randomBytes } from 'node:crypto';
import { EventEmitter, once } from 'node:events';
import { createServer } from 'node:net';
import { expect, it, vi } from 'vitest';
import {
  isPlaceholderContact,
  maskContact,
  isPushContact,
  parsePushProxy,
} from '../../server/config.js';
import { vapidKeys } from '../../server/keys.js';
import { createPushTransport, sendPush } from '../../server/transport.js';

const mocks = vi.hoisted(() => ({ request: vi.fn(), proxyResponse: vi.fn() }));
vi.mock('node:https', () => ({
  request: mocks.request,
  Agent: class {
    readonly keepAlive = true;
    destroy() {}
  },
}));
vi.mock('undici', async (importOriginal) => {
  const actual = await importOriginal<typeof import('undici')>();
  return {
    ...actual,
    request: (...args: Parameters<typeof actual.request>) =>
      mocks.proxyResponse() ?? actual.request(...args),
  };
});

const config = {
  privateKey: 'a'.repeat(64),
  contact: 'mailto:test@example.com',
};

function subscription() {
  const browser = createECDH('prime256v1');
  browser.generateKeys();
  return {
    endpoint: 'https://fcm.googleapis.com/fcm/send/test',
    keys: {
      p256dh: browser.getPublicKey().toString('base64url'),
      auth: randomBytes(16).toString('base64url'),
    },
  };
}
it('creates an encrypted VAPID request and binds the actual HTTPS socket to the delivery signal', async () => {
  const device = subscription();
  let ciphertext: Buffer | undefined;
  mocks.request.mockImplementation((_url, _options, callback) => {
    const req = new EventEmitter() as EventEmitter & {
      end: (body: Buffer) => void;
    };
    req.end = (body) => {
      ciphertext = body;
      callback({
        statusCode: 201,
        on() {
          return this;
        },
        resume: vi.fn(),
      });
    };
    return req;
  });
  const signal = new AbortController().signal;
  expect(
    await sendPush(device, { title: 'Private reminder text' }, config, signal, {
      ttl: 3_600,
      urgency: 'high',
    }),
  ).toBe(201);
  const [url, options] = mocks.request.mock.calls[0]!;
  expect(url.href).toBe(device.endpoint);
  expect(options).toMatchObject({ method: 'POST', signal });
  // Pushes share kept-alive TLS connections instead of a new socket each time.
  expect(options.agent).toMatchObject({ keepAlive: true });
  expect(options.headers).toMatchObject({ TTL: 3_600, Urgency: 'high' });
  expect(options.headers['Content-Encoding']).toBe('aes128gcm');
  expect(options.headers.Authorization).toMatch(/^vapid t=/u);
  expect(ciphertext?.length).toBeGreaterThan(100);
  expect(ciphertext?.toString()).not.toContain('Private reminder text');
});

it.each(['http', 'https', 'socks5'])(
  'accepts a configured %s proxy URL',
  (protocol) => {
    expect(
      parsePushProxy(
        `${protocol}://operator:percent%40encoded@proxy.example.com:3000`,
      ).hostname,
    ).toBe('proxy.example.com');
  },
);

it('rejects invalid proxy configuration without echoing it', () => {
  for (const url of [
    'ftp://proxy.example.com:9000',
    'https://name:do-not-echo@proxy.example.com/path',
    'socks5://name:invalid%escape@proxy.example.com:1080',
  ]) {
    expect(() => parsePushProxy(url)).toThrow(
      'Must be an HTTP, HTTPS or SOCKS5 proxy URL without a path, query or fragment.',
    );
  }
});

it.each(['http', 'socks5'])(
  'uses the configured %s tunnel without falling back to a direct send',
  async (protocol) => {
    const seen: string[] = [];
    const sockets = new Set<import('node:net').Socket>();
    const proxy = createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
      socket.on('error', () => {});
      if (protocol === 'http') {
        socket.once('data', (bytes) => {
          seen.push(bytes.toString().split('\r\n')[0]!);
          // A tunnel rejection must be treated as a connection failure, never an expired gateway subscription.
          socket.end('HTTP/1.1 410 Gone\r\nContent-Length: 0\r\n\r\n');
        });
      } else {
        socket.once('data', () => {
          socket.write(Buffer.from([5, 0]));
          socket.once('data', (bytes) => {
            seen.push(bytes.subarray(5, 5 + bytes[4]!).toString());
            socket.end(Buffer.from([5, 2, 0, 1, 0, 0, 0, 0, 0, 0]));
          });
        });
      }
    });
    proxy.listen(0, '127.0.0.1');
    await once(proxy, 'listening');
    const address = proxy.address();
    if (!address || typeof address === 'string')
      throw new Error('No proxy port.');
    mocks.request.mockClear();
    try {
      await expect(
        sendPush(
          subscription(),
          { title: 'Private reminder text' },
          { ...config, proxyUrl: `${protocol}://127.0.0.1:${address.port}` },
          AbortSignal.timeout(3_000),
        ),
      ).rejects.toMatchObject({
        message: 'Web Push proxy transport failed.',
        // A refused tunnel never reached the push service, so the delivery may retry.
        ...(protocol === 'http' ? { sent: false } : {}),
      });
      expect(seen).toEqual([
        protocol === 'http'
          ? 'CONNECT fcm.googleapis.com:443 HTTP/1.1'
          : 'fcm.googleapis.com',
      ]);
      expect(mocks.request).not.toHaveBeenCalled();
    } finally {
      for (const socket of sockets) socket.destroy();
      proxy.close();
      await once(proxy, 'close');
    }
  },
);

it('returns the gateway status even when discarding the proxy response body fails', async () => {
  const dump = vi.fn(async () => {
    throw new Error('The unread response was aborted.');
  });
  mocks.proxyResponse.mockReturnValueOnce({ statusCode: 201, body: { dump } });
  expect(
    await sendPush(
      subscription(),
      { title: 'Private reminder text' },
      { ...config, proxyUrl: 'https://localhost:3128' },
      AbortSignal.timeout(3_000),
    ),
  ).toBe(201);
  // The body is drained up to a small bound, never parsed, so the pooled connection can be reused.
  expect(dump).toHaveBeenCalledWith({ limit: 16_384 });
});

it.each([
  ['ECONNREFUSED', false],
  ['ENOTFOUND', false],
  ['CERT_HAS_EXPIRED', false],
  ['ECONNRESET', true],
  [undefined, true],
])(
  'tells whether a direct %s failure may have reached the push service',
  async (code, sent) => {
    const warn = vi.fn();
    mocks.request.mockImplementationOnce(() => {
      const req = new EventEmitter() as EventEmitter & { end: () => void };
      req.end = () =>
        req.emit('error', Object.assign(new Error('socket failed'), { code }));
      return req;
    });
    await expect(
      createPushTransport({ warn }).send(
        subscription(),
        { title: 'Test' },
        config,
        AbortSignal.timeout(3_000),
      ),
    ).rejects.toMatchObject({ sent, message: 'Web Push transport failed.' });
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'web_push.transport_failed',
        code,
        submitted: sent ? 'unknown' : 'no',
      }),
      expect.any(String),
    );
  },
);

it('authenticates to a SOCKS5 proxy with credentials decoded exactly once', async () => {
  const username = 'push@team%40';
  const password = 'relay:p%25#';
  const expected = Buffer.concat([
    Buffer.from([1, Buffer.byteLength(username)]),
    Buffer.from(username),
    Buffer.from([Buffer.byteLength(password)]),
    Buffer.from(password),
  ]);
  let client: import('node:net').Socket | undefined;
  let authenticated = false;
  let target: string | undefined;
  const proxy = createServer((socket) => {
    client = socket;
    socket.on('error', () => {});
    socket.once('data', (greeting) => {
      if (!greeting.subarray(2).includes(2)) {
        socket.end(Buffer.from([5, 255]));
        return;
      }
      socket.write(Buffer.from([5, 2]));
      socket.once('data', (credentials) => {
        authenticated = expected.equals(credentials);
        if (!authenticated) {
          socket.end(Buffer.from([1, 1]));
          return;
        }
        socket.write(Buffer.from([1, 0]));
        socket.once('data', (connect) => {
          target = connect.subarray(5, 5 + connect[4]!).toString();
          // Stop at the local proxy after verifying authentication and tunnel negotiation.
          socket.end(Buffer.from([5, 2, 0, 1, 0, 0, 0, 0, 0, 0]));
        });
      });
    });
  });
  proxy.listen(0, '127.0.0.1');
  await once(proxy, 'listening');
  try {
    const address = proxy.address();
    if (!address || typeof address === 'string')
      throw new Error('No proxy port.');
    const proxyUrl = `socks5://${encodeURIComponent(username)}:${encodeURIComponent(password)}@127.0.0.1:${address.port}`;
    await expect(
      sendPush(
        subscription(),
        { title: 'Test' },
        { ...config, proxyUrl },
        AbortSignal.timeout(3_000),
      ),
    ).rejects.toThrow('Web Push proxy transport failed.');
    expect(authenticated).toBe(true);
    expect(target).toBe('fcm.googleapis.com');
  } finally {
    client?.destroy();
    proxy.close();
    await once(proxy, 'close');
  }
});

it('accepts hex and base64url VAPID private keys and rejects malformed ones', () => {
  const hex = 'a'.repeat(64);
  const encoded = Buffer.from(hex, 'hex').toString('base64url');
  expect(vapidKeys(encoded)).toEqual(vapidKeys(hex));
  expect(vapidKeys(`${encoded}=`)).toEqual(vapidKeys(hex));
  for (const value of [
    '',
    '0'.repeat(64),
    `${encoded.slice(0, 42)}!`,
    `${encoded.slice(0, 40)}+/==`,
    encoded.slice(1),
  ])
    expect(() => vapidKeys(value)).toThrow('32-byte P-256 private key');
});

it('requires a reachable contact and recognizes the placeholder one', () => {
  for (const value of ['mailto:ops@company.test', 'https://company.test/push'])
    expect(isPushContact(value)).toBe(true);
  for (const value of [
    'mailto:',
    'mailto:ops',
    'https://',
    'http://a.test',
    '',
  ])
    expect(isPushContact(value)).toBe(false);
  expect(isPlaceholderContact('mailto:admin@example.com')).toBe(true);
  expect(isPlaceholderContact('https://www.example.org/contact')).toBe(true);
  expect(isPlaceholderContact('mailto:ops@company.test')).toBe(false);
  expect(maskContact('mailto:ops@company.test')).toBe(
    'mailto:o***@company.test',
  );
  expect(maskContact('https://company.test/push?token=x')).toBe(
    'https://company.test',
  );
});
