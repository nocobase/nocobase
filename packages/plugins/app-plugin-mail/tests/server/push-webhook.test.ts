import { generateKeyPairSync, sign, type JsonWebKey } from 'node:crypto';

import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import { createMailProviderRegistry } from '../../server/registry.js';
import { createMailPushWebhookRoutes } from '../../server/callbacks/push-webhook.js';
import { gmailMailProviderDefinition } from '../../server/adapters/gmail/definition.js';
import {
  createGooglePushTokenVerifier,
  GOOGLE_OIDC_JWKS_URL,
  type GooglePushTokenVerifier,
} from '../../server/adapters/gmail/push-auth.js';
import {
  mailProviderRegistryToken,
  mailRuntimeToken,
  mailStoreToken,
} from '../../server/tokens.js';
import type { MailProviderDefinition, MailStore } from '../../server/types.js';

const SECRET = 'push-webhook-secret-that-is-at-least-32-characters';

describe('Mail push webhook route', () => {
  it('rejects a missing URL secret without parsing the payload', async () => {
    const parse = vi.fn(() => ({
      ok: true as const,
      value: { notifications: [] },
    }));
    const { router } = await createRouter({ parse });

    const response = await router.request(
      '/mail/webhooks/test/company/wrong-secret',
      { method: 'POST' },
    );

    expect(response.status).toBe(401);
    expect(parse).not.toHaveBeenCalled();
  });

  it.each([{ pushEnabled: false }, { pushWebhookUrl: undefined }])(
    'refuses the calls of earlier subscriptions once push is off: %j',
    async (mail) => {
      const parse = vi.fn(() => ({
        ok: true as const,
        value: { notifications: [] },
      }));
      const schedulePushSyncBatch = vi.fn(async () => undefined);
      const { router } = await createRouter(
        { parse },
        schedulePushSyncBatch,
        mail,
      );
      const response = await router.request(
        `/mail/webhooks/test/company/${SECRET}`,
        { method: 'POST' },
      );
      expect(response.status).toBe(401);
      expect(parse).not.toHaveBeenCalled();
      expect(schedulePushSyncBatch).not.toHaveBeenCalled();
    },
  );

  it('echoes a Provider validation challenge as plain text', async () => {
    const { router } = await createRouter({
      parse: ({ query }) => ({
        ok: true,
        value: {
          challengeResponse: query.validationToken,
          notifications: [],
        },
      }),
    });

    const response = await router.request(
      `/mail/webhooks/test/company/${SECRET}?validationToken=opaque%20challenge`,
      { method: 'POST' },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/plain');
    await expect(response.text()).resolves.toBe('opaque challenge');
  });

  it('validates client state and schedules one incremental sync per account', async () => {
    const schedulePushSyncBatch = vi.fn(async () => undefined);
    const { router } = await createRouter(
      {
        parse: () => ({
          ok: true,
          value: {
            notifications: [
              {
                providerSubscriptionId: 'subscription-1',
                clientState: SECRET,
              },
              {
                providerSubscriptionId: 'subscription-1',
                clientState: SECRET,
              },
            ],
          },
        }),
      },
      schedulePushSyncBatch,
    );

    const response = await router.request(
      `/mail/webhooks/test/company/${SECRET}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value: [] }),
      },
    );

    expect(response.status).toBe(202);
    expect(schedulePushSyncBatch).toHaveBeenCalledTimes(1);
    expect(schedulePushSyncBatch).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'account-1' }),
    ]);
  });

  it('rejects a mismatched Provider client state', async () => {
    const schedulePushSyncBatch = vi.fn(async () => undefined);
    const { router } = await createRouter(
      {
        parse: () => ({
          ok: true,
          value: {
            notifications: [
              {
                providerSubscriptionId: 'subscription-1',
                clientState: 'wrong-state',
              },
            ],
          },
        }),
      },
      schedulePushSyncBatch,
    );

    const response = await router.request(
      `/mail/webhooks/test/company/${SECRET}`,
      { method: 'POST' },
    );

    expect(response.status).toBe(401);
    expect(schedulePushSyncBatch).not.toHaveBeenCalled();
  });

  it('rejects an oversized body even without a content-length header', async () => {
    const parse = vi.fn(() => ({
      ok: true as const,
      value: { notifications: [] },
    }));
    const { router } = await createRouter({ parse });

    const response = await router.request(
      `/mail/webhooks/test/company/${SECRET}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value: 'x'.repeat(1_000_000) }),
      },
    );

    expect(response.status).toBe(413);
    expect(parse).not.toHaveBeenCalled();
  });

  describe('Gmail Pub/Sub OIDC', () => {
    const gmailBody = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer token',
      },
      body: JSON.stringify({
        message: {
          data: Buffer.from(
            JSON.stringify({ emailAddress: 'user@example.com' }),
          ).toString('base64url'),
        },
      }),
    };
    const oidc = {
      gmailPushAudience: 'https://app.example.com/mail/webhooks',
      gmailPushServiceAccount: 'push@project.iam.gserviceaccount.com',
      providers: { google: { type: 'gmail' } },
    };

    it('accepts a verified token at the address without the secret', async () => {
      const schedulePushSyncBatch = vi.fn(async () => undefined);
      const verify = vi.fn<GooglePushTokenVerifier>(async () => true);
      const { router } = await createRouter(
        gmailMailProviderDefinition.push!,
        schedulePushSyncBatch,
        oidc,
        { definition: gmailMailProviderDefinition, verify },
      );
      const response = await router.request(
        '/mail/webhooks/gmail/google',
        gmailBody,
      );
      expect(response.status).toBe(202);
      expect(verify).toHaveBeenCalledWith('Bearer token', {
        audience: oidc.gmailPushAudience,
        serviceAccountEmail: oidc.gmailPushServiceAccount,
      });
      expect(schedulePushSyncBatch).toHaveBeenCalledTimes(1);
    });

    it('requires the token even with the secret once it is configured', async () => {
      const schedulePushSyncBatch = vi.fn(async () => undefined);
      const { router } = await createRouter(
        gmailMailProviderDefinition.push!,
        schedulePushSyncBatch,
        oidc,
        {
          definition: gmailMailProviderDefinition,
          verify: async () => false,
        },
      );
      for (const path of [
        '/mail/webhooks/gmail/google',
        `/mail/webhooks/gmail/google/${SECRET}`,
      ])
        expect((await router.request(path, gmailBody)).status).toBe(401);
      expect(schedulePushSyncBatch).not.toHaveBeenCalled();
    });

    it.each([
      ['nothing', {}],
      ['only an audience', { gmailPushAudience: oidc.gmailPushAudience }],
      [
        'only a service account',
        { gmailPushServiceAccount: oidc.gmailPushServiceAccount },
      ],
    ])(
      'keeps requiring the secret while %s is configured',
      async (_name, configured) => {
        const verify = vi.fn<GooglePushTokenVerifier>(async () => true);
        const schedulePushSyncBatch = vi.fn(async () => undefined);
        const { router } = await createRouter(
          gmailMailProviderDefinition.push!,
          schedulePushSyncBatch,
          { ...configured, providers: { google: { type: 'gmail' } } },
          { definition: gmailMailProviderDefinition, verify },
        );
        expect(
          (await router.request('/mail/webhooks/gmail/google', gmailBody))
            .status,
        ).toBe(401);
        expect(
          (
            await router.request(
              `/mail/webhooks/gmail/google/${SECRET}`,
              gmailBody,
            )
          ).status,
        ).toBe(202);
        expect(verify).not.toHaveBeenCalled();
        expect(schedulePushSyncBatch).toHaveBeenCalledTimes(1);
      },
    );
  });
});

describe('Google push token verifier', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = {
    ...publicKey.export({ format: 'jwk' }),
    kid: 'key-1',
    alg: 'RS256',
    use: 'sig',
  };
  const now = Date.UTC(2026, 11, 17);
  const expected = {
    audience: 'https://app.example.com/mail/webhooks',
    serviceAccountEmail: 'push@project.iam.gserviceaccount.com',
  };
  const claims = {
    iss: 'https://accounts.google.com',
    aud: expected.audience,
    email: expected.serviceAccountEmail,
    email_verified: true,
    iat: now / 1000 - 60,
    exp: now / 1000 + 3600,
  };
  const segment = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = (
    payload: object = claims,
    { kid = 'key-1', key = privateKey } = {},
  ) => {
    const signed = `${segment({ alg: 'RS256', kid, typ: 'JWT' })}.${segment(payload)}`;
    return `Bearer ${signed}.${sign('RSA-SHA256', Buffer.from(signed), key).toString('base64url')}`;
  };
  const verifier = (keys: readonly JsonWebKey[] = [jwk]) => {
    const fetch = vi.fn(async () => Response.json({ keys }));
    return {
      fetch,
      verify: createGooglePushTokenVerifier({ fetch, now: () => now }),
    };
  };

  it('accepts a token Google signed for the audience and caches the keys', async () => {
    const { fetch, verify } = verifier();
    await expect(verify(token(), expected)).resolves.toBe(true);
    await expect(
      verify(token({ ...claims, iss: 'accounts.google.com' }), expected),
    ).resolves.toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(GOOGLE_OIDC_JWKS_URL, expect.anything());
  });

  it.each([
    ['no header', undefined],
    ['a malformed token', 'Bearer not-a-token'],
    ['an expired token', token({ ...claims, exp: now / 1000 - 600 })],
    ['another audience', token({ ...claims, aud: 'https://evil.example.com' })],
    ['another issuer', token({ ...claims, iss: 'https://evil.example.com' })],
    [
      'another service account',
      token({ ...claims, email: 'x@evil.example.com' }),
    ],
    ['a token without an email', token({ ...claims, email: undefined })],
    ['an unverified email', token({ ...claims, email_verified: undefined })],
    ['an email marked unverified', token({ ...claims, email_verified: false })],
    ['another signing key', token(claims, { key: other.privateKey })],
    ['an unknown key id', token(claims, { kid: 'key-2' })],
  ])('refuses %s', async (_name, authorization) => {
    const { verify } = verifier();
    await expect(verify(authorization, expected)).resolves.toBe(false);
  });

  it('refuses every token while no service account is expected', async () => {
    const { verify } = verifier();
    await expect(
      verify(token(), { ...expected, serviceAccountEmail: '' }),
    ).resolves.toBe(false);
  });

  it('refuses every token while the keys cannot be fetched', async () => {
    const verify = createGooglePushTokenVerifier({
      fetch: async () => new Response('unavailable', { status: 503 }),
      now: () => now,
    });
    await expect(verify(token(), expected)).resolves.toBe(false);
  });
});

async function createRouter(
  push: NonNullable<MailProviderDefinition['push']>,
  schedulePushSyncBatch = vi.fn(async () => undefined),
  mail: object = {},
  {
    definition,
    verify = async () => false,
  }: {
    readonly definition?: MailProviderDefinition;
    readonly verify?: GooglePushTokenVerifier;
  } = {},
): Promise<{ readonly router: Hono }> {
  const registry = createMailProviderRegistry().register(
    definition ??
      ({
        type: 'test',
        label: 'Test',
        capabilities: {
          receive: true,
          send: false,
          incrementalSync: true,
          pushNotifications: true,
          folders: false,
          labels: false,
          drafts: false,
          moveMessage: false,
          aliases: false,
        },
        push,
        createAdapter: async () => {
          throw new Error('Not used by webhook parsing.');
        },
      } as MailProviderDefinition),
  );
  const activeAccount = {
    id: 'account-1',
    userId: 'user-1',
    provider: { type: 'test', name: 'company' },
    address: 'user@example.com',
    credentialReference: 'credential-1',
    scopes: [],
    status: 'active' as const,
  };
  const store = {
    findPushSubscription: async () => ({
      accountId: 'account-1',
      provider: { type: 'test', name: 'company' },
      providerSubscriptionId: 'subscription-1',
      configurationFingerprint: 'fingerprint',
      renewAfter: '2099-01-01T00:00:00.000Z',
      expiresAt: '2099-01-02T00:00:00.000Z',
      updatedAt: '2026-09-07T00:00:00.000Z',
    }),
    getAccount: async () => activeAccount,
    findActiveAccountsForPush: async () => [activeAccount],
  } as unknown as MailStore;
  const container = new ServiceContainer();
  container.instance(mailProviderRegistryToken, registry);
  container.instance(mailStoreToken, store);
  container.instance(mailRuntimeToken, {
    start: () => undefined,
    scheduleAutomaticSync: () => undefined,
    createAutomaticSyncRuns: async () => 0,
    schedulePushSync: async () => false,
    schedulePushSyncBatch,
    kick: () => undefined,
    publishPending: async () => undefined,
    close: async () => undefined,
  });
  const config = new AppConfig();
  config.get = <TValue>(): TValue =>
    ({
      automaticSyncIntervalMs: 300_000,
      syncBatchSize: 100,
      pushWebhookUrl: 'https://app.example.com/mail/webhooks',
      pushWebhookSecret: SECRET,
      providers: { company: { type: 'test' } },
      ...mail,
    }) as TValue;
  const contribution = await createMailPushWebhookRoutes({
    verifyGooglePushToken: verify,
  }).createRouter({
    appName: 'test',
    publicBasePath: '/test',
    config,
    paths: createAppPaths({ rootDir: '/missing' }),
    router: new Hono(),
    container,
  });
  const router = new Hono();
  router.route('/', contribution);
  return { router };
}
