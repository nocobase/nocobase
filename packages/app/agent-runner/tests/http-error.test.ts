import { expect, it } from 'vitest';
import { ApiClient, ApiError } from '../src/lib/http.ts';

it('retries a revision race but does not retry a generic conflict', () => {
  expect(
    new ApiError(409, 'REVISION_CONFLICT', 'Quota changed.').transient,
  ).toBe(true);
  expect(
    new ApiError(409, 'CONFLICT', 'Known reset clears automatically.')
      .transient,
  ).toBe(false);
});

it('includes the server header when a gateway response is empty', async () => {
  const client = new ApiClient({
    server: 'https://example.test',
    headers: {},
    fetch: async () =>
      new Response(null, { status: 403, headers: { server: 'nginx' } }),
  });

  await expect(client.request('POST', 'events', {})).rejects.toMatchObject({
    reason: 'HTTP_403',
    message: 'POST /events answered 403 (server="nginx")',
  });
});

it('redacts credentials and normalizes newlines in a plain-text gateway response', async () => {
  const client = new ApiClient({
    server: 'https://example.test',
    headers: {},
    fetch: async () =>
      new Response('Request rejected\nAuthorization: Bearer sample-value', {
        status: 403,
        headers: { server: 'nginx' },
      }),
  });

  await expect(client.request('POST', 'events', {})).rejects.toMatchObject({
    message:
      'POST /events answered 403 (server="nginx" body="Request rejected Authorization: [REDACTED]")',
  });
});

it('keeps the message and metadata of a standard API error', async () => {
  const client = new ApiClient({
    server: 'https://example.test',
    headers: {},
    fetch: async () =>
      Response.json(
        {
          error: {
            code: 409,
            status: 'ABORTED',
            reason: 'REVISION_CONFLICT',
            domain: 'agents',
            message: 'Revision changed.',
            metadata: { revision: 2 },
          },
        },
        { status: 409, headers: { server: 'nginx' } },
      ),
  });

  await expect(client.request('POST', 'events', {})).rejects.toMatchObject({
    status: 409,
    reason: 'REVISION_CONFLICT',
    message: 'Revision changed.',
    metadata: { revision: 2 },
  });
});
