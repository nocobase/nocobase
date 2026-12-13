import { expect } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import {
  signIn,
  DEFAULT_ADMIN_CREDENTIALS,
} from '@nocobase/app-plugin-authentication/testing';

import { createStandaloneServer } from '../../server/standalone.js';

// Mail's services are set up under System settings › Integrations and reach Mail without a restart, beside the one
// config.yml already holds.
const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
    secrets: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
    mail: {
      providers: {
        'microsoft-365': {
          type: 'microsoft',
          clientId: 'from-the-file',
          clientSecret: 'file-secret',
        },
      },
    },
  },
});

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json', origin: 'http://localhost' },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

interface Provider {
  readonly name: string;
  readonly type: string;
  readonly configured?: boolean;
}

test('saves mail services on the Integrations page into mail.providers without a restart', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const providers = async () =>
    (
      (await (await admin.fetch('/mail/providers')).json()) as {
        data: Provider[];
      }
    ).data.filter((provider) => provider.configured !== false);

  // The file's Microsoft service is listed read-only on its kind; Gmail has none yet.
  const listed = (await (await admin.fetch('/integrations')).json()) as {
    data: {
      id: string;
      family: string | null;
      context: { oauthCallbackUrl?: string } | null;
      config: { staticEntries: { name: string; source: string }[] } | null;
    }[];
  };
  // Each kind of mail service on the card of the service its credentials come from, under the ids saved
  // connections refer to.
  const kinds = listed.data.filter((kind) => kind.id.startsWith('mail-'));
  expect(kinds.map(({ id, family }) => ({ id, family }))).toEqual([
    { id: 'mail-gmail', family: 'google' },
    { id: 'mail-microsoft', family: 'microsoft' },
    { id: 'mail-imap-smtp', family: 'imap-smtp' },
  ]);
  expect(
    kinds.find((kind) => kind.id === 'mail-microsoft')?.config?.staticEntries,
  ).toEqual([
    expect.objectContaining({ name: 'microsoft-365', source: 'config' }),
  ]);
  // The callback to enter in Google's console, under the application's base path.
  expect(kinds[0]?.context?.oauthCallbackUrl).toMatch(
    /^http:\/\/localhost(?:\/[\w-]+)*\/mail\/oauth\/callback$/u,
  );
  const catalog = (await (
    await admin.fetch('/integrations/catalog')
  ).json()) as {
    data: {
      id: string;
      packageName: string;
      enabled: boolean;
      icon: string | null;
      purposes: string[];
    }[];
  };
  expect(
    catalog.data.filter(
      (entry) => entry.packageName === '@nocobase/app-plugin-mail',
    ),
  ).toEqual(
    ['google', 'microsoft', 'imap-smtp'].map((id) =>
      expect.objectContaining({
        id,
        enabled: true,
        icon: expect.stringContaining('<svg'),
        purposes: ['mail'],
      }),
    ),
  );
  expect((await providers()).map((provider) => provider.name)).toEqual([
    'microsoft-365',
  ]);

  // Gmail saved: Mail offers it at once.
  const gmail = await admin.fetch(
    '/integrations/connections',
    json('POST', {
      integration: 'mail-gmail',
      enabled: true,
      settings: { clientId: 'page-client' },
      secrets: { clientSecret: 'page-secret' },
    }),
  );
  expect(gmail.status).toBe(201);
  const saved = ((await gmail.json()) as { data: { id: string; name: string } })
    .data;
  expect(saved.name).toBe('google');
  // Where it has always been kept, so connections saved before the cards moved still reach Mail.
  expect(
    testApp.application.config.get<Record<string, unknown>>(
      'mail.providers.google',
    ),
  ).toMatchObject({ type: 'gmail', clientId: 'page-client' });
  expect(await providers()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ name: 'google', type: 'gmail' }),
    ]),
  );

  // Two IMAP/SMTP services under their own names; a name already used is refused.
  const imap = (name: string) =>
    admin.fetch(
      '/integrations/connections',
      json('POST', {
        integration: 'mail-imap-smtp',
        name,
        enabled: true,
        settings: {
          imap: { host: 'imap.example.com', port: 993, secure: true },
          smtp: { host: 'smtp.example.com', port: 465, secure: true },
        },
      }),
    );
  expect((await imap('imap-sales')).status).toBe(201);
  expect((await imap('imap-support')).status).toBe(201);
  const duplicate = await imap('imap-sales');
  expect(duplicate.status).toBe(409);
  expect(await duplicate.json()).toMatchObject({
    error: { reason: 'NAME_TAKEN' },
  });
  expect(
    (await providers())
      .filter((provider) => provider.type === 'imap-smtp')
      .map((provider) => provider.name),
  ).toEqual(['imap-sales', 'imap-support']);

  // An invalid port is refused by field, and what runs stays as it was.
  const invalid = await admin.fetch(
    '/integrations/connections',
    json('POST', {
      integration: 'mail-imap-smtp',
      name: 'imap-broken',
      enabled: true,
      settings: {
        imap: { host: 'imap.example.com', port: 70000, secure: true },
        smtp: { host: 'smtp.example.com', port: 465, secure: true },
      },
    }),
  );
  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toMatchObject({
    error: {
      reason: 'INVALID_SETTINGS',
      metadata: { issues: [expect.objectContaining({ path: 'imap.port' })] },
    },
  });
  // A Gmail service without its secret is refused too.
  const secretless = await admin.fetch(
    '/integrations/connections',
    json('POST', {
      integration: 'mail-gmail',
      name: 'google-2',
      enabled: true,
      settings: { clientId: 'x' },
    }),
  );
  expect(await secretless.json()).toMatchObject({
    error: {
      reason: 'INVALID_CONFIG',
      metadata: { issues: [{ path: 'clientSecret' }] },
    },
  });
  expect((await providers()).map((provider) => provider.name).sort()).toEqual([
    'google',
    'imap-sales',
    'imap-support',
    'microsoft-365',
  ]);

  // Disabled, Gmail is gone from Mail at once.
  const disabled = await admin.fetch(
    `/integrations/connections/${saved.id}`,
    json('PATCH', { enabled: false }),
  );
  expect(disabled.status).toBe(200);
  expect((await providers()).map((provider) => provider.name)).not.toContain(
    'google',
  );
});
