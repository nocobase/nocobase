import { expect, it, vi } from 'vitest';

import {
  auditSnapshot,
  mergeAuditRedactRules,
  readAuditBody,
  redactAuditString,
} from '../src/redact.js';

it('stops waiting for a slow response snapshot and leaves the original stream intact', async () => {
  let source: ReadableStreamDefaultController<Uint8Array> | undefined;
  const response = new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        source = controller;
      },
    }),
    { headers: { 'content-type': 'application/json' } },
  );
  vi.useFakeTimers();
  try {
    const snapshot = readAuditBody(response);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(snapshot).resolves.toEqual({ $auditTruncated: true });
    source?.enqueue(new TextEncoder().encode('{"data":"arrived"}'));
    source?.close();
    await expect(response.json()).resolves.toEqual({ data: 'arrived' });
  } finally {
    vi.useRealTimers();
  }
});

it('keeps business fields, masks credential names and applies custom rules regardless of case', () => {
  expect(
    auditSnapshot(
      {
        statusCode: 200,
        countryCode: 'CN',
        orderCode: 'SO-1',
        postalCode: '100000',
        statement: 'paid',
        state: 'approved',
        oauthState: 'csrf-value',
        code: 'oauth-code',
        privateKey: 'pem',
        passphrase: 'words',
        pin: '1234',
        cvv: '123',
        ssn: '000-00-0000',
        jwt: 'header.payload.signature',
        IdentityNumber: 'id-1',
        profile: { Mobile: '13800138000', name: 'visible' },
      },
      { fields: ['identitynumber'], paths: ['PROFILE.mobile'] },
    ),
  ).toEqual({
    statusCode: 200,
    countryCode: 'CN',
    orderCode: 'SO-1',
    postalCode: '100000',
    statement: 'paid',
    state: 'approved',
    oauthState: '******',
    code: '******',
    privateKey: '******',
    passphrase: '******',
    pin: '******',
    cvv: '******',
    ssn: '******',
    jwt: '******',
    IdentityNumber: '******',
    profile: { Mobile: '******', name: 'visible' },
  });
});

it('keeps permission set keys while masking credential keys', () => {
  expect(
    auditSnapshot({
      key: 'reviewers',
      data: { key: 'reviewers', apiKey: 'api', secretKey: 'secret' },
      accessKey: 'access',
      signingKey: 'signing',
      AWS_ACCESS_KEY: 'access',
      'webhook-signing-key': 'signing',
    }),
  ).toEqual({
    key: 'reviewers',
    data: { key: 'reviewers', apiKey: '******', secretKey: '******' },
    accessKey: '******',
    signingKey: '******',
    AWS_ACCESS_KEY: '******',
    'webhook-signing-key': '******',
  });
});

it('still masks bare keys by field, path or credential value', () => {
  const value = { key: 'reviewers', items: [{ key: 'internal' }] };
  expect(auditSnapshot(value, { fields: ['KEY'] })).toEqual({
    key: '******',
    items: [{ key: '******' }],
  });
  expect(auditSnapshot(value, { paths: ['items.Key'] })).toEqual({
    key: 'reviewers',
    items: [{ key: '******' }],
  });
  expect(auditSnapshot({ key: 'Bearer example' })).toEqual({ key: '******' });
});

it('marks an oversized snapshot with a dedicated marker distinct from business fields', () => {
  expect(auditSnapshot({ truncated: true, note: 'kept' })).toEqual({
    truncated: true,
    note: 'kept',
  });
  const oversized = auditSnapshot({
    items: Array.from({ length: 1200 }, (_, index) => ({
      index: 100_000 + index,
    })),
  });
  expect(oversized).toMatchObject({ $auditTruncated: true });
  expect((oversized as { size: number }).size).toBeGreaterThan(16 * 1024);
});

it.each([
  ['Authorization: Bearer abcDEF0123456789xyz', '******'],
  ['basic dXNlcjpwYXNzd29yZA==', '******'],
  ['token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl inside', '******'],
  ['Authorization: Bearer abc', '******'],
  ['token Bearer onlyletters, retry later', '******'],
  ['header Basic not-base64!! sent', '******'],
  ['Basic Zm9v and more text', '******'],
  ['bearerless value without a scheme', 'bearerless value without a scheme'],
  [
    'see https://user:pass@example.com/path?token=abc#frag for details',
    'see https://example.com/path?[redacted] for details',
  ],
  [
    'Webhook "https://hooks.example.com/hooks/T000/B000/XXXX" failed',
    'Webhook "https://hooks.example.com/hooks/[redacted]/B000/XXXX" failed',
  ],
  [
    'https://example.com/api/webhook/abc123',
    'https://example.com/api/webhook/[redacted]',
  ],
  [
    '(https://example.com/a?b=c) and https://example.com/plain',
    '(https://example.com/a?[redacted]) and https://example.com/plain',
  ],
])(
  'masks credentials in a string value only in fixed formats: %s',
  (input, expected) => {
    expect(redactAuditString(input)).toBe(expected);
    expect(auditSnapshot({ note: input })).toEqual({ note: expected });
  },
);

it('merges redaction rules from every level without duplicates', () => {
  expect(mergeAuditRedactRules(undefined, { fields: ['a'] })).toEqual({
    fields: ['a'],
  });
  expect(
    mergeAuditRedactRules(
      { fields: ['a'], paths: ['x.y'] },
      { fields: ['a', 'b'] },
      undefined,
    ),
  ).toEqual({ fields: ['a', 'b'], paths: ['x.y'] });
});
