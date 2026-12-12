import { afterEach, expect, it, vi } from 'vitest';
import { createResendTransport } from '../src/index.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const config = {
  provider: 'resend' as const,
  apiKey: 'synthetic-key',
  from: 'sender@example.test',
};
const message = {
  to: 'recipient@example.test',
  subject: 'Synthetic',
  text: 'Synthetic body',
};

it('uses an idempotency key and redacts provider errors without SDK console output', async () => {
  const fetch = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        name: 'rate_limit_exceeded',
        message: 'synthetic-key recipient@example.test Synthetic body',
      }),
      { status: 429 },
    ),
  );
  vi.stubGlobal('fetch', fetch);
  const log = vi.spyOn(console, 'error');
  const transport = createResendTransport(config);
  const result = await transport.send(message, {
    idempotencyKey: 'synthetic-delivery',
  });
  expect(result).toMatchObject({
    status: 'failed',
    disposition: 'same_provider',
    error: { category: 'rate_limit' },
  });
  expect(JSON.stringify(result)).not.toContain('synthetic-key');
  expect(JSON.stringify(result)).not.toContain('recipient@example.test');
  const request = fetch.mock.calls[0]![1] as RequestInit;
  expect(new Headers(request.headers).get('idempotency-key')).toBe(
    'synthetic-delivery',
  );
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
  await transport.close();
});

it('waits for fetch that ignores cancellation and queues beyond capacity without starting more', async () => {
  vi.useFakeTimers();
  const releases: Array<(value: Response) => void> = [];
  const fetch = vi.fn(
    () => new Promise<Response>((resolve) => releases.push(resolve)),
  );
  vi.stubGlobal('fetch', fetch);
  const transport = createResendTransport(config, { queueTimeoutMs: 60_000 });
  const original = Array.from({ length: 4 }, () => transport.send(message));
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(4);
  // Deadlines expire, but the slots stay taken until the original requests end.
  const queued = Array.from({ length: 4 }, () => transport.send(message));
  await vi.advanceTimersByTimeAsync(60_001);
  expect(fetch).toHaveBeenCalledTimes(4);
  for (const result of await Promise.all(queued))
    expect(result).toMatchObject({
      status: 'failed',
      disposition: 'same_provider',
      error: { code: 'MAIL_QUEUE_TIMEOUT', category: 'rate_limit' },
    });
  const close = transport.close();
  expect(transport.close()).toBe(close);
  let closed = false;
  const closing = close.then(() => {
    closed = true;
  });
  await vi.advanceTimersByTimeAsync(5_001);
  expect(closed).toBe(false);
  expect(await transport.send(message)).toMatchObject({
    status: 'failed',
    error: { code: 'MAIL_TRANSPORT_CLOSED' },
  });
  expect(fetch).toHaveBeenCalledTimes(4);
  for (const release of releases)
    release(new Response(JSON.stringify({ id: 'synthetic-id' })));
  expect((await Promise.all(original)).map((result) => result.status)).toEqual([
    'accepted',
    'accepted',
    'accepted',
    'accepted',
  ]);
  await closing;
  expect(closed).toBe(true);
  expect((await transport.send(message)).status).toBe('failed');
});

it('runs as many requests as its concurrency limit and queues the rest for its queue time', async () => {
  vi.useFakeTimers();
  const releases: Array<() => void> = [];
  const fetch = vi.fn(
    () =>
      new Promise<Response>((resolve) =>
        releases.push(() =>
          resolve(new Response(JSON.stringify({ id: 'synthetic-id' }))),
        ),
      ),
  );
  vi.stubGlobal('fetch', fetch);
  const transport = createResendTransport(config, {
    concurrency: 2,
    queueTimeoutMs: 1_000,
  });
  const sends = Array.from({ length: 5 }, () => transport.send(message));
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(2);
  // Each released request lets one queued message start.
  releases.shift()!();
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(3);
  releases.shift()!();
  releases.shift()!();
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(5);
  releases.splice(0).forEach((release) => release());
  expect((await Promise.all(sends)).map((result) => result.status)).toEqual(
    Array.from({ length: 5 }, () => 'accepted'),
  );
  // A message still waiting after the queue time is refused without being sent.
  const blockers = Array.from({ length: 2 }, () => transport.send(message));
  await vi.advanceTimersByTimeAsync(0);
  const waiting = transport.send(message);
  await vi.advanceTimersByTimeAsync(1_001);
  expect(await waiting).toMatchObject({
    status: 'failed',
    disposition: 'same_provider',
    error: { code: 'MAIL_QUEUE_TIMEOUT' },
  });
  expect(fetch).toHaveBeenCalledTimes(7);
  releases.splice(0).forEach((release) => release());
  await Promise.all(blockers);
  await transport.close();
});

it.each([
  {
    response: () =>
      new Response('<html>Too many</html>', {
        status: 429,
        headers: { 'retry-after': '7' },
      }),
    expected: {
      status: 'failed',
      disposition: 'same_provider',
      retryAfterMs: 7_000,
      error: { category: 'rate_limit' },
    },
  },
  {
    response: () => new Response('<html>Forbidden</html>', { status: 403 }),
    expected: {
      status: 'failed',
      disposition: 'never',
      error: { category: 'authentication' },
    },
  },
  {
    response: () => new Response('Bad gateway', { status: 502 }),
    expected: {
      status: 'failed',
      disposition: 'same_provider',
      error: { category: 'provider' },
    },
  },
  {
    response: () =>
      new Response(null, {
        status: 302,
        headers: { location: 'https://elsewhere.example.test/' },
      }),
    expected: {
      status: 'failed',
      disposition: 'never',
      error: { category: 'configuration' },
    },
  },
])(
  'classifies an error answer without a Resend body by its status: $expected.error.category',
  async ({ response, expected }) => {
    const fetch = vi.fn().mockResolvedValue(response());
    vi.stubGlobal('fetch', fetch);
    const transport = createResendTransport(config);
    const result = await transport.send(message);
    expect(result).toMatchObject(expected);
    expect((fetch.mock.calls[0]![1] as RequestInit).redirect).toBe('manual');
    await transport.close();
  },
);

it.each(['null', '"queued"', 'not json'])(
  'reports an unknown submission for a success answer that is not a JSON object: %s',
  async (body) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(body, { status: 200 })),
    );
    const transport = createResendTransport(config);
    expect(await transport.send(message)).toEqual({
      status: 'submission_unknown',
      error: {
        code: 'application_error',
        category: 'network',
        message: 'Resend request failed.',
      },
    });
    await transport.close();
  },
);

it('sends an HTML-only message without an empty text part', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ id: 'synthetic-id' })));
  vi.stubGlobal('fetch', fetch);
  const transport = createResendTransport(config);
  await transport.send({
    to: 'recipient@example.test',
    subject: 'Synthetic',
    html: '<p>Synthetic</p>',
  });
  const body = JSON.parse(
    (fetch.mock.calls[0]![1] as RequestInit).body as string,
  ) as Record<string, unknown>;
  expect(body).toMatchObject({ html: '<p>Synthetic</p>' });
  expect(body).not.toHaveProperty('text');
  await transport.close();
});

it('returns a retryable result and never sends a message whose start-by time passed while it waited', async () => {
  vi.useFakeTimers();
  const releases: Array<() => void> = [];
  const fetch = vi.fn(
    () =>
      new Promise<Response>((resolve) =>
        releases.push(() =>
          resolve(new Response(JSON.stringify({ id: 'synthetic-id' }))),
        ),
      ),
  );
  vi.stubGlobal('fetch', fetch);
  const transport = createResendTransport(config, { concurrency: 1 });
  const first = transport.send(message);
  await vi.advanceTimersByTimeAsync(0);
  const late = transport.send(message, { startBy: Date.now() + 1_000 });
  vi.setSystemTime(Date.now() + 2_000);
  releases.shift()!();
  expect((await first).status).toBe('accepted');
  expect(await late).toMatchObject({
    status: 'failed',
    disposition: 'same_provider',
    error: { code: 'MAIL_QUEUE_TIMEOUT' },
  });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetch).toHaveBeenCalledTimes(1);
  await transport.close();
});
