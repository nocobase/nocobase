import {
  AppConfig,
  envString,
  type AppConfigRuleInput,
  type AppConfigRules,
} from '@nocobase/app-server/config';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, vi } from 'vitest';
import { z } from 'zod';

import { isConnectionsError } from '../../server/errors.js';
import {
  attachIntegrationsConfig,
  integrationsConfigOverlayOf,
} from '../../server/services/config-overlay.js';
import type { IntegrationDefinition } from '../../server/tokens.js';
import { createService, migrations } from '../helpers/fixtures.js';

const test = createDatabaseTest({ migrations });

/** Two kinds of one mail-like service, kept side by side under `mail.providers`, each entry under its own name. */
const kinds: readonly IntegrationDefinition[] = [
  {
    id: 'svc-oauth',
    family: 'svc',
    secretFields: ['clientSecret'],
    settingsSchema: z.strictObject({ clientId: z.string().min(1) }),
    config: {
      path: 'mail.providers',
      entries: 'named',
      defaultName: 'google',
      fixed: { type: 'gmail' },
    },
    validateConfig: (value) =>
      value.clientSecret ? [] : [{ path: 'clientSecret', message: 'Required' }],
    usage: (names) =>
      Promise.resolve(Object.fromEntries(names.map((name) => [name, 3]))),
  },
  {
    id: 'svc-server',
    family: 'svc',
    secretFields: [],
    settingsSchema: z.strictObject({
      host: z.string().min(1),
      port: z.number().int(),
    }),
    config: {
      path: 'mail.providers',
      entries: 'named',
      defaultName: 'imap-smtp',
      fixed: { type: 'imap-smtp' },
    },
  },
];

/** A `mail` section whose rule refuses a port above 65535, as a section's validator would. */
const mailRules: AppConfigRuleInput = {
  validators: [
    ((value: { providers?: Record<string, { port?: number }> }, context) => {
      for (const [name, provider] of Object.entries(value.providers ?? {}))
        if ((provider.port ?? 0) > 65535)
          context.error(`providers.${name}.port`, 'Port is out of range');
    }) as AppConfigRules['validators'][number],
  ],
  public: [],
  env: { MAIL_GOOGLE_ID: envString('providers.google.clientId') },
  // As Mail declares it: its services apply at once, every other setting after a restart.
  apply: [{ 'providers.**': 'live' }],
};

/** An application configuration with a file that already holds one entry, the overlay attached after it. */
async function configWithFile(
  environment: Record<string, string> = {},
  rules: AppConfigRuleInput = mailRules,
): Promise<AppConfig> {
  const config = new AppConfig();
  config.load({
    name: 'file',
    read: () =>
      Promise.resolve({
        kind: 'map',
        value: {
          mail: {
            providers: {
              'microsoft-365': {
                type: 'gmail',
                clientId: 'from-file',
                clientSecret: 'file-secret',
              },
            },
          },
        },
      }),
  });
  attachIntegrationsConfig(config);
  await config.loadAll();
  config.defineSections(new Map([['mail', rules]]));
  await config.loadSectionEnvironment(environment);
  return config;
}

function setUp(
  connection: Parameters<typeof createService>[0],
  config: AppConfig,
  logger?: Parameters<typeof createService>[2],
) {
  const fixture = createService(connection, config, logger);
  for (const kind of kinds) fixture.registry.register(kind);
  return fixture;
}

const providers = (config: AppConfig) =>
  config.get<Record<string, Record<string, unknown>>>('mail.providers');

describe('configuration kept by the integrations page', () => {
  test('applies a saved connection to app.config at once, keeps it as enabled: false when disabled, and takes it away when deleted', async ({
    connection,
  }) => {
    const config = await configWithFile();
    const { config: integrations, registry } = setUp(connection, config);
    const created = await integrations.create({
      integration: 'svc-oauth',
      enabled: true,
      settings: { clientId: 'page-id' },
      secrets: { clientSecret: 'page-secret' },
    });
    expect(created.name).toBe('google');
    expect(providers(config)).toEqual({
      'microsoft-365': expect.objectContaining({ clientId: 'from-file' }),
      google: {
        type: 'gmail',
        clientId: 'page-id',
        clientSecret: 'page-secret',
        enabled: true,
      },
    });

    // Disabled, the whole entry stays, its client and secret with it, so whatever reads it can tell it is switched off.
    await integrations.update(created.id, { enabled: false });
    expect(providers(config)?.google).toEqual({
      type: 'gmail',
      clientId: 'page-id',
      clientSecret: 'page-secret',
      enabled: false,
    });
    await integrations.update(created.id, { enabled: true });
    expect(providers(config)?.google).toMatchObject({
      clientId: 'page-id',
      enabled: true,
    });
    // `enabled` is each connection's own, never a fixed value.
    expect(() =>
      registry.register({
        ...kinds[1]!,
        id: 'svc-fixed',
        config: { ...kinds[1]!.config!, fixed: { enabled: true } },
      }),
    ).toThrow(/fixes "enabled"/u);

    await integrations.remove(created.id);
    expect(Object.keys(providers(config) ?? {})).toEqual(['microsoft-365']);
  });

  test('says when a section holds what is saved for a restart, not applying it live', async ({
    connection,
  }) => {
    const { apply: _live, ...restartOnly } = mailRules;
    const config = await configWithFile({}, { ...restartOnly, apply: [] });
    const warn = vi.fn();
    const { config: integrations } = setUp(connection, config, {
      info: () => undefined,
      warn,
      error: () => undefined,
    });
    await integrations.create({
      integration: 'svc-server',
      name: 'imap-sales',
      enabled: true,
      settings: { host: 'imap.example.com', port: 993 },
    });
    expect(providers(config)?.['imap-sales']).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('only after a restart'),
      { paths: expect.arrayContaining(['mail.providers.imap-sales.host']) },
    );
  });

  test('fills the overlay from what is saved when the application starts', async ({
    connection,
  }) => {
    const first = setUp(connection, await configWithFile());
    await first.config.create({
      integration: 'svc-server',
      name: 'imap-sales',
      enabled: true,
      settings: { host: 'imap.example.com', port: 993 },
    });
    // Another start: the overlay is empty until the plugin refreshes it from the database.
    const config = await configWithFile();
    const { config: integrations } = setUp(connection, config);
    expect(providers(config)?.['imap-sales']).toBeUndefined();
    await integrations.refresh();
    expect(providers(config)?.['imap-sales']).toEqual({
      type: 'imap-smtp',
      host: 'imap.example.com',
      port: 993,
      enabled: true,
    });
  });

  test('keeps one name per entry across the kinds sharing a key, files included, and never renames one', async ({
    connection,
  }) => {
    const { config: integrations } = setUp(connection, await configWithFile());
    const saved = await integrations.create({
      integration: 'svc-server',
      name: 'company',
      enabled: true,
      settings: { host: 'imap.example.com', port: 993 },
    });
    const refusal = (work: Promise<unknown>) =>
      work.then(
        () => undefined,
        (error: unknown) => (isConnectionsError(error) ? error.code : error),
      );
    await expect(
      refusal(
        integrations.create({
          integration: 'svc-oauth',
          name: 'company',
          settings: { clientId: 'x' },
          secrets: { clientSecret: 'y' },
        }),
      ),
    ).resolves.toBe('NAME_TAKEN');
    await expect(
      refusal(
        integrations.create({
          integration: 'svc-oauth',
          name: 'microsoft-365',
          settings: { clientId: 'x' },
          secrets: { clientSecret: 'y' },
        }),
      ),
    ).resolves.toBe('NAME_TAKEN');
    await expect(
      refusal(
        integrations.create({
          integration: 'svc-server',
          name: 'not.a.key',
          settings: { host: 'h', port: 1 },
        }),
      ),
    ).resolves.toBe('INVALID_NAME');
    await expect(
      refusal(integrations.update(saved.id, { name: 'renamed' })),
    ).resolves.toBe('NAME_IMMUTABLE');
  });

  test('puts a change the configuration refuses back, keeping the running configuration and naming the field', async ({
    connection,
  }) => {
    const config = await configWithFile();
    const { config: integrations, service } = setUp(connection, config);
    const saved = await integrations.create({
      integration: 'svc-server',
      name: 'imap-sales',
      enabled: true,
      settings: { host: 'imap.example.com', port: 993 },
    });
    const error = await integrations
      .update(saved.id, { settings: { host: 'imap.example.com', port: 70000 } })
      .catch((caught: unknown) => caught);
    expect(isConnectionsError(error, 'INVALID_CONFIG')).toBe(true);
    expect(isConnectionsError(error) && error.details).toEqual({
      issues: [{ path: 'port', message: 'Port is out of range' }],
    });
    expect(providers(config)?.['imap-sales']).toMatchObject({ port: 993 });
    await expect(service.get(saved.id)).resolves.toMatchObject({
      settings: { host: 'imap.example.com', port: 993 },
    });

    // A new entry the integration's own check refuses is not kept either.
    const refused = await integrations
      .create({
        integration: 'svc-oauth',
        name: 'second',
        enabled: true,
        settings: { clientId: 'x' },
      })
      .catch((caught: unknown) => caught);
    expect(isConnectionsError(refused) && refused.details).toEqual({
      issues: [{ path: 'clientSecret', message: 'Required' }],
    });
    await expect(service.list('svc-oauth')).resolves.toEqual([]);
  });

  test('reads the entries the files hold, without their secrets, and the fields environment variables set', async ({
    connection,
  }) => {
    const config = await configWithFile({ MAIL_GOOGLE_ID: 'from-env' });
    const { config: integrations } = setUp(connection, config);
    await integrations.create({
      integration: 'svc-oauth',
      enabled: true,
      settings: { clientId: 'page-id' },
      secrets: { clientSecret: 'page-secret' },
    });
    // The environment wins over the page.
    expect(providers(config)?.google).toMatchObject({ clientId: 'from-env' });
    const oauth = kinds[0]!;
    expect(integrations.staticEntries(oauth)).toEqual([
      {
        name: 'microsoft-365',
        source: 'config',
        value: expect.objectContaining({ clientId: 'from-file' }),
      },
    ]);
    // The other kind keeps nothing in the file: the entry there is of the first kind.
    expect(integrations.staticEntries(kinds[1]!)).toEqual([]);
    expect(integrations.environmentLocks(oauth)).toEqual([
      { variable: 'MAIL_GOOGLE_ID', path: 'google.clientId' },
    ]);
    await expect(integrations.usage(oauth, ['google'])).resolves.toEqual({
      google: 3,
    });
  });

  test('keeps a separate overlay for each application configuration in the process', async ({
    connection,
  }) => {
    const one = await configWithFile();
    const other = await configWithFile();
    expect(integrationsConfigOverlayOf(one)).not.toBe(
      integrationsConfigOverlayOf(other),
    );
    await setUp(connection, one).config.create({
      integration: 'svc-server',
      name: 'only-here',
      enabled: true,
      settings: { host: 'h', port: 1 },
    });
    expect(providers(one)?.['only-here']).toBeDefined();
    expect(providers(other)?.['only-here']).toBeUndefined();
  });

  test('stores what is saved and says why it is not applied when the application never attached the overlay', async ({
    connection,
  }) => {
    const config = new AppConfig();
    await config.loadAll();
    const warn = vi.fn();
    const fixture = createService(connection, config);
    for (const kind of kinds) fixture.registry.register(kind);
    const { IntegrationsConfigService } =
      await import('../../server/services/integrations-config.js');
    const { DatabaseIntegrationConfigStore } =
      await import('../../server/services/config-store.js');
    const integrations = new IntegrationsConfigService({
      store: new DatabaseIntegrationConfigStore(fixture.service),
      integrations: fixture.registry,
      config,
      logger: { info: vi.fn(), warn, error: vi.fn() },
    });
    expect(integrations.attached).toBe(false);
    await integrations.refresh();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('attachIntegrationsConfig'),
    );
    const saved = await integrations.create({
      integration: 'svc-server',
      enabled: true,
      settings: { host: 'h', port: 1 },
    });
    expect(saved.name).toBe('imap-smtp');
    expect(config.get('mail')).toBeUndefined();
  });
});
