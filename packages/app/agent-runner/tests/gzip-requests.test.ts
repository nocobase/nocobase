import { gunzipSync } from 'node:zlib';

import { expect, it, vi } from 'vitest';

import { ApiClient } from '../src/lib/http.ts';
import { HEADERS, RUNNER_ROUTES, routePath } from '../src/protocol/index.ts';

const run = { runId: 'run/1' };
const job = { jobId: 'job/1' };
const routes = [
  routePath(RUNNER_ROUTES.events, run),
  routePath(RUNNER_ROUTES.complete, run),
  routePath(RUNNER_ROUTES.fail, run),
  routePath(RUNNER_ROUTES.jobEvents, job),
  routePath(RUNNER_ROUTES.jobComplete, job),
  routePath(RUNNER_ROUTES.jobFail, job),
];

const payload = { detail: 'A report with café and 🧪' };

it.each(routes)('compresses the negotiated report %s', async (route) => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (url, init) => {
    const request = new Request(url, init);
    expect(new URL(request.url).pathname).toBe(`/main${route}`);
    expect(request.headers.get('content-type')).toBe('application/gzip');
    expect(request.headers.get(HEADERS.runnerKey)).toBe('test-runner-key');
    expect(
      JSON.parse(gunzipSync(await request.arrayBuffer()).toString('utf8')),
    ).toEqual(payload);
    return Response.json({ data: { ok: true } });
  });
  const client = new ApiClient({
    server: 'http://example.test/main',
    headers: { [HEADERS.runnerKey]: 'test-runner-key' },
    gzipRequests: true,
    fetch,
  });
  await expect(client.request('POST', route, payload)).resolves.toEqual({
    data: { ok: true },
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('sends JSON before negotiation and for unrelated POST requests', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (url, init) => {
    const request = new Request(url, init);
    expect(request.headers.get('content-type')).toBe('application/json');
    expect(await request.json()).toEqual(payload);
    return Response.json({ data: { ok: true } });
  });
  const client = new ApiClient({
    server: 'http://example.test',
    headers: {},
    fetch,
  });
  await client.request('POST', routes[0], payload);
  client.gzipRequests = true;
  for (const route of [
    RUNNER_ROUTES.heartbeat,
    RUNNER_ROUTES.claim,
    routePath(RUNNER_ROUTES.start, run),
  ])
    await client.request('POST', route, payload);
  expect(fetch).toHaveBeenCalledTimes(4);
});

it('retries the same request as JSON once when gzip receives 415', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(
      new Response('Unsupported Media Type', { status: 415 }),
    )
    .mockResolvedValueOnce(Response.json({ data: { ok: true } }));
  const client = new ApiClient({
    server: 'http://example.test/main/',
    headers: { [HEADERS.runnerKey]: 'test-runner-key' },
    gzipRequests: true,
    fetch,
  });
  await expect(client.request('POST', routes[0], payload)).resolves.toEqual({
    data: { ok: true },
  });
  expect(fetch).toHaveBeenCalledTimes(2);
  const [first, fallback] = fetch.mock.calls.map(
    ([url, init]) => new Request(url, init),
  );
  expect(first.url).toBe(fallback.url);
  expect(first.headers.get('content-type')).toBe('application/gzip');
  expect(fallback.headers.get('content-type')).toBe('application/json');
  expect(fallback.headers.get(HEADERS.runnerKey)).toBe('test-runner-key');
  expect(await fallback.json()).toEqual(
    JSON.parse(gunzipSync(await first.arrayBuffer()).toString('utf8')),
  );
});

it('returns a 413 without resubmitting the report', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () => new Response(null, { status: 413 }),
  );
  const client = new ApiClient({
    server: 'http://example.test',
    headers: {},
    gzipRequests: true,
    fetch,
  });
  await expect(
    client.request('POST', routes[0], payload),
  ).rejects.toMatchObject({ status: 413 });
  expect(fetch).toHaveBeenCalledTimes(1);
});
