import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { serverPath } from '../src/dynamic/session.ts';
import { ApiClient } from '../src/lib/http.ts';

function recorder(): { urls: string[]; fetch: typeof fetch } {
  const urls: string[] = [];
  const fetcher = (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response(JSON.stringify({ data: { ok: true } }), {
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;
  return { urls, fetch: fetcher };
}

describe('ApiClient below a base path', () => {
  const server = 'https://acme.example.com/main';
  const schema = z.object({ ok: z.boolean() });

  it('identifies business requests as CLI actions for audit attribution', async () => {
    let headers: Headers | undefined;
    const client = new ApiClient({
      server,
      headers: {},
      fetch: (async (_input, init) => {
        headers = new Headers(init?.headers);
        return new Response(JSON.stringify({ data: { ok: true } }));
      }) as typeof fetch,
    });
    await client.post('/api/agents/runs/failed/retry', {}, schema);
    expect(headers?.get('x-nocobase-client')).toBe('cli');
  });

  it('does not repeat the base path of a route that already names it', async () => {
    const { urls, fetch } = recorder();
    const client = new ApiClient({ server, headers: {}, fetch });
    await client.post(serverPath(server, '/api/auth/device/code'), {}, schema);
    expect(urls).toEqual([
      'https://acme.example.com/main/api/auth/device/code',
    ]);
  });

  it('takes a route without the base path below the base', async () => {
    const { urls, fetch } = recorder();
    const client = new ApiClient({ server, headers: {}, fetch });
    await client.get('/api/cli/manifest', schema);
    expect(urls).toEqual(['https://acme.example.com/main/api/cli/manifest']);
  });

  it('keeps structured download errors and omits query values from HTTP fallbacks', async () => {
    const error = {
      code: 403,
      status: 'PERMISSION_DENIED',
      domain: 'files',
      reason: 'DOWNLOAD_DENIED',
      message: 'Access denied',
      metadata: { file: 'report' },
    };
    const client = new ApiClient({
      server,
      headers: {},
      fetch: async () => Response.json({ error }, { status: 403 }),
    });
    await expect(client.download('/api/files/report')).rejects.toMatchObject({
      status: 403,
      apiStatus: error.status,
      reason: error.reason,
      message: error.message,
      metadata: error.metadata,
    });
    const unavailable = new ApiClient({
      server,
      headers: {},
      fetch: async () => new Response('Bad gateway', { status: 502 }),
    });
    await expect(
      unavailable.get('/api/files?name=report', schema),
    ).rejects.toMatchObject({
      reason: 'HTTP_502',
      message: 'GET /main/api/files answered 502',
    });
  });
});
