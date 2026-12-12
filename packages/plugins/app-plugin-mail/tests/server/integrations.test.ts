import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import {
  countAccountsUsing,
  mailIntegrationDefinitions,
  resolveIntegrationsRegistry,
} from '../../server/integrations.js';
import { mailStoreToken } from '../../server/tokens.js';
import type { MailStore } from '../../server/types.js';

function setUp(config: Record<string, unknown> = {}) {
  const container = new ServiceContainer();
  container.instance(mailStoreToken, {
    countAccountsByProvider: () =>
      Promise.resolve([
        {
          providerType: 'gmail',
          providerName: 'google',
          status: 'active',
          count: 3,
        },
        {
          providerType: 'gmail',
          providerName: 'google',
          status: 'removing',
          count: 1,
        },
        {
          providerType: 'gmail',
          providerName: 'google',
          status: 'revoked',
          count: 2,
        },
        {
          providerType: 'imap-smtp',
          providerName: 'google',
          status: 'active',
          count: 7,
        },
      ]),
  } as unknown as MailStore);
  const definitions = mailIntegrationDefinitions(
    {
      publicBasePath: '/main',
      config: {
        get: (key: string) => config[key],
      } as never,
    },
    container,
  );
  const byId = (id: string) => definitions.find((item) => item.id === id)!;
  return { definitions, byId };
}

describe('Mail services as integrations', () => {
  it('keeps each kind as named entries under mail.providers carrying its type, on the card of its service', () => {
    const { definitions } = setUp();
    expect(
      definitions.map(({ id, family, config, secretFields }) => ({
        id,
        family,
        config,
        secretFields,
      })),
    ).toEqual([
      {
        id: 'mail-gmail',
        family: 'google',
        secretFields: ['clientSecret'],
        config: {
          path: 'mail.providers',
          entries: 'named',
          defaultName: 'google',
          fixed: { type: 'gmail' },
        },
      },
      {
        id: 'mail-microsoft',
        family: 'microsoft',
        secretFields: ['clientSecret'],
        config: {
          path: 'mail.providers',
          entries: 'named',
          defaultName: 'microsoft-365',
          fixed: { type: 'microsoft' },
        },
      },
      {
        id: 'mail-imap-smtp',
        family: 'imap-smtp',
        secretFields: [],
        config: {
          path: 'mail.providers',
          entries: 'named',
          defaultName: 'imap-smtp',
          fixed: { type: 'imap-smtp' },
        },
      },
    ]);
  });

  it('checks the settings and the whole value as the adapters do', () => {
    const { byId } = setUp();
    const imap = byId('mail-imap-smtp');
    const endpoint = { host: 'imap.example.com', port: 993, secure: true };
    expect(
      imap.settingsSchema.safeParse({ imap: endpoint, smtp: endpoint }).success,
    ).toBe(true);
    const refused = imap.settingsSchema.safeParse({
      imap: { ...endpoint, port: 70000 },
      smtp: endpoint,
    });
    expect(refused.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'imap.port',
    ]);
    expect(
      byId('mail-gmail').settingsSchema.safeParse({ clientId: '' }).success,
    ).toBe(false);
    expect(
      byId('mail-gmail').validateConfig({ type: 'gmail', clientId: 'id' }),
    ).toEqual([{ path: 'clientSecret', message: expect.any(String) }]);
    expect(
      byId('mail-microsoft').validateConfig({
        type: 'microsoft',
        clientId: 'id',
        clientSecret: 'secret',
      }),
    ).toEqual([]);
    expect(
      imap.validateConfig({
        type: 'imap-smtp',
        imap: { ...endpoint, host: ' ' },
        smtp: endpoint,
      }),
    ).toEqual([{ path: '', message: 'IMAP host is required.' }]);
  });

  it('counts the accounts still using a service of its own type', async () => {
    const { byId } = setUp();
    await expect(
      byId('mail-gmail').usage(['google', 'other']),
    ).resolves.toEqual({
      google: 5,
      other: 0,
    });
    expect(countAccountsUsing([], 'gmail', ['google'])).toEqual({ google: 0 });
  });

  it('tells the OAuth forms the redirect address, under the public origin and base path', () => {
    const { byId } = setUp({
      app: { publicOrigin: 'https://mail.example.com' },
    });
    expect(
      byId('mail-gmail').clientContext({ origin: 'http://10.0.0.2:13000' }),
    ).toEqual({
      oauthCallbackUrl: 'https://mail.example.com/main/mail/oauth/callback',
    });
    expect(
      byId('mail-imap-smtp').clientContext({ origin: 'http://x' }),
    ).toEqual({});
  });

  it('finds the registry the Integrations plugin binds, and none without it', async () => {
    const container = new ServiceContainer();
    expect(resolveIntegrationsRegistry(container)).toBeUndefined();
    // The token as the Integrations plugin exports it: the contract's own, which Mail resolves without importing the plugin.
    const { integrationsToken } =
      await import('@nocobase/app-plugin-integrations/server/tokens');
    const registry = {
      register: () => undefined,
      get: () => undefined,
      list: () => [],
    };
    container.instance(integrationsToken, registry);
    expect(resolveIntegrationsRegistry(container)).toBe(registry);
  });
});
