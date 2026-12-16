import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import {
  AppConfig,
  AppConfigInvalidError,
  defaultAppConfigs,
} from '@nocobase/app-server/config';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-server/runtime';
import { ApiError } from '@nocobase/app-server/router';
import {
  applyConfigStoreChanges,
  ConfigRevisionConflictError,
  ConfigStoreError,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';

import { mailConfig, type MailConfig } from '../../server/config.js';
import { gmailMailProviderDefinition } from '../../server/adapters/gmail/definition.js';
import { imapSmtpMailProviderDefinition } from '../../server/adapters/imap-smtp/definition.js';
import { MailProvidersService } from '../../server/services/providers.js';
import { MailCoreProvider } from '../../server/providers/mail-core.js';
import {
  mailProviderRegistryToken,
  mailServiceToken,
} from '../../server/tokens.js';
import type {
  MailProviderDefinition,
  MailProviderRegistry,
  MailService,
} from '../../server/types.js';
import type { MailSettingsOverview } from '../../shared/mail.js';
import { mailApiRoutes, testMailAuthorization } from '../helpers/api-routes.js';

const server = { host: 'mail.example.com', port: 993, secure: true };

const gmail = {
  name: 'google',
  type: 'gmail',
  clientId: 'client-1',
  clientSecret: 'fixture-client-secret',
};

/** The settings routes over the application's real configuration and a store kept in memory. */
async function settings({
  actions = ['read', 'manage'],
  accounts = {},
  store = true,
  register = () => {},
}: {
  readonly actions?: readonly string[];
  readonly accounts?: Readonly<Record<string, number>>;
  readonly store?: boolean;
  /** What another plugin registers, before the store is attached. */
  readonly register?: (registry: MailProviderRegistry) => void;
} = {}) {
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () =>
        new AppConfig().load({
          name: 'configuration-file',
          read: async () => ({
            kind: 'map',
            value: {
              mail: {
                providers: {
                  deployed: {
                    type: 'imap-smtp',
                    imap: server,
                    smtp: server,
                    sentFolder: 'Sent',
                  },
                },
              },
            },
          }),
        }),
      defaultConfigs: defaultAppConfigs({ mail: mailConfig }),
      plugins: defineServerPlugins([]),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'mail-settings-test',
      appName: 'mail-settings-test',
      basePath: '',
      mode: 'embedded',
      paths: { rootDir: process.cwd() },
      env: { MAIL_SYNC_BATCH_SIZE: '150' },
      registerDisposer(): void {},
    },
  );
  const { config } = runtime;
  // Mail's own registration wires the registry to the configuration; the routes then run over a stand-in service.
  const mailContainer = new ServiceContainer();
  new MailCoreProvider({
    config,
    container: mailContainer,
  } as unknown as AppPluginApplication).register();
  const registry = mailContainer.resolve(mailProviderRegistryToken);
  const container = new ServiceContainer();
  container.instance(mailProviderRegistryToken, registry);
  registry.register(gmailMailProviderDefinition);
  registry.register(imapSmtpMailProviderDefinition);
  register(registry);
  let snapshot: ConfigStoreSnapshot = { revision: '0', entries: {} };
  if (store)
    await config.attachStore({
      name: 'memory',
      shared: false,
      read: async () => snapshot,
      write: async (changes, { expectedRevision }) => {
        if (expectedRevision !== snapshot.revision)
          throw new ConfigRevisionConflictError();
        snapshot = {
          revision: String(Number(snapshot.revision) + 1),
          entries: applyConfigStoreChanges(snapshot.entries, changes),
        };
        return snapshot;
      },
    });
  // The application installs the full translation; its statuses are what the routes pass on.
  config.toApiError = async (error) =>
    error instanceof ConfigStoreError
      ? new ApiError({
          status:
            error.code === 'CONFIG_REVISION_CONFLICT'
              ? 'ABORTED'
              : 'FAILED_PRECONDITION',
          reason: error.code,
          domain: 'config',
          message: error.message,
        })
      : error instanceof AppConfigInvalidError
        ? new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'CONFIG_INVALID',
            domain: 'config',
            message: error.message,
          })
        : undefined;

  container.instance(authenticationToken, {
    required: () => async (context, next) => {
      context.set('auth', { user: { id: 'admin' }, session: {} });
      await next();
    },
  } as Auth);
  container.instance(authorizationToken, {
    middleware: () => async (context, next) => {
      context.set(
        'authz',
        testMailAuthorization(
          async ({ resource, action }) =>
            resource.id === 'mail.admin' && actions.includes(action),
        ),
      );
      await next();
    },
  } as unknown as AppAuthorization);
  const providers = new MailProvidersService({
    registry,
    listProviderConfigs: () =>
      Object.entries(config.get<MailConfig>('mail')!.providers).map(
        ([name, provider]) => ({ ...provider, name }),
      ),
  });
  container.instance(mailServiceToken, {
    listProviders: (options) => providers.listProviders(options),
    countAccountsByProvider: async () =>
      Object.entries(accounts).map(([providerName, count]) => ({
        providerName,
        providerType: 'gmail',
        status: 'active',
        count,
      })),
  } as Partial<MailService> as MailService);
  const router = new Hono().route(
    '/',
    await mailApiRoutes.createRouter({
      config,
      container,
      publicBasePath: '/main',
    } as unknown as AppPluginApplication),
  );
  const call = async (method: string, path: string, body?: unknown) => {
    const response = await router.request(`/mail/settings/${path}`, {
      method,
      ...(body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
            headers: { 'content-type': 'application/json' },
          }),
    });
    const text = await response.text();
    return {
      status: response.status,
      text,
      body: text ? JSON.parse(text) : undefined,
    };
  };
  const overview = async (): Promise<MailSettingsOverview> =>
    (await call('GET', 'overview')).body.data;
  const mail = () => config.get<MailConfig>('mail')!;
  return { call, overview, mail, config, registry };
}

describe('Mail settings saved at runtime', () => {
  it('adds, changes and removes a Provider at once without ever answering its secret', async () => {
    const { call, overview, mail } = await settings();

    const created = await call('POST', 'providers', gmail);
    expect(created.status).toBe(201);
    expect(created.text).not.toContain(gmail.clientSecret);
    expect(created.body.data).toMatchObject({
      name: 'google',
      editable: true,
      enabled: true,
      settings: { clientId: 'client-1', secrets: { clientSecret: true } },
    });
    expect(mail().providers.google).toMatchObject({ clientId: 'client-1' });

    const { revision } = (await overview()).configuration!;
    const updated = await call('PATCH', 'providers/google', {
      revision,
      clientId: 'client-2',
      enabled: false,
      pushTopicName: 'projects/p/topics/t',
    });
    expect(updated.status).toBe(200);
    expect(mail().providers.google).toEqual({
      type: 'gmail',
      clientId: 'client-2',
      clientSecret: gmail.clientSecret,
      enabled: false,
      pushTopicName: 'projects/p/topics/t',
    });

    const cleared = await call('PATCH', 'providers/google', {
      revision: (await overview()).configuration!.revision,
      pushTopicName: null,
    });
    expect(cleared.status).toBe(200);
    expect(mail().providers.google).not.toHaveProperty('pushTopicName');

    expect((await call('DELETE', 'providers/google')).status).toBe(204);
    expect(mail().providers).not.toHaveProperty('google');
  });

  it('refuses a taken name, an outdated revision, invalid input and fields of another type', async () => {
    const { call, mail } = await settings();
    expect(
      (await call('POST', 'providers', { ...gmail, name: 'deployed' })).body,
    ).toMatchObject({ error: { reason: 'MAIL_PROVIDER_NAME_TAKEN' } });
    for (const invalid of [
      { ...gmail, name: 'a.b' },
      { ...gmail, clientSecret: ' ' },
      { ...gmail, tenant: 'common' },
      { name: 'imap', type: 'imap-smtp', imap: server },
    ])
      expect((await call('POST', 'providers', invalid)).status).toBe(400);

    await call('POST', 'providers', gmail);
    expect(
      await call('PATCH', 'providers/google', { revision: '0', clientId: 'x' }),
    ).toMatchObject({
      status: 409,
      body: { error: { reason: 'CONFIG_REVISION_CONFLICT' } },
    });
    expect(
      (
        await call('PATCH', 'providers/google', {
          revision: '1',
          tenant: 'common',
        })
      ).status,
    ).toBe(400);
    expect(mail().providers.google.clientId).toBe('client-1');
  });

  it('saves changes to a Provider from config.yml over it, and never deletes it', async () => {
    const { call, overview, mail, config } = await settings();
    expect((await overview()).providers[0]).toMatchObject({
      name: 'deployed',
      editable: true,
    });
    expect((await overview()).providers[0]).not.toHaveProperty('deletable');
    const patch = async (body: object) =>
      call('PATCH', 'providers/deployed', {
        revision: (await overview()).configuration!.revision,
        ...body,
      });

    const changed = await patch({
      imap: { ...server, host: 'imap.new.example.com' },
      sentFolder: null,
    });
    expect(changed.status).toBe(200);
    expect(changed.body.data.settings.imap.host).toBe('imap.new.example.com');
    expect(changed.body.data.settings).not.toHaveProperty('sentFolder');
    // Only what differs is stored, so the rest keeps following config.yml.
    expect(config.isStored('mail.providers.deployed.imap.port')).toBe(false);

    await patch({ imap: server, sentFolder: 'Sent' });
    expect(config.isStored('mail.providers.deployed')).toBe(false);

    expect((await patch({ enabled: false })).status).toBe(200);
    expect(mail().providers.deployed.enabled).toBe(false);
    expect(await call('DELETE', 'providers/deployed')).toMatchObject({
      status: 400,
      body: { error: { reason: 'MAIL_PROVIDER_NOT_DELETABLE' } },
    });
  });

  it('names a Provider by its title, keeping the generated name accounts refer to', async () => {
    const { call, overview, mail } = await settings();
    const { name: _name, ...unnamed } = gmail;
    const created = await call('POST', 'providers', {
      ...unnamed,
      title: ' 公司邮箱 ',
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      name: 'gmail',
      title: '公司邮箱',
    });
    expect(
      (await call('POST', 'providers', { ...unnamed, title: 'Second' })).body
        .data.name,
    ).toBe('gmail-2');
    const rename = async (name: string, title: string) =>
      call('PATCH', `providers/${name}`, {
        revision: (await overview()).configuration!.revision,
        title,
      });
    // Taken by another title, or by the name one without a title is shown as.
    for (const title of ['SECOND', 'deployed', ' '])
      expect((await rename('gmail', title)).status).not.toBe(200);
    expect((await rename('gmail', '销售邮箱')).status).toBe(200);
    expect((await rename('deployed', 'Intranet')).status).toBe(200);
    expect(mail().providers).toMatchObject({
      gmail: { title: '销售邮箱', clientId: gmail.clientId },
      deployed: { title: 'Intranet' },
    });
  });

  it('keeps Providers in use in place', async () => {
    const { call, overview, mail } = await settings({
      accounts: { google: 2 },
    });
    expect((await call('DELETE', 'providers/missing')).status).toBe(404);
    await call('POST', 'providers', gmail);
    expect((await overview()).providers[1]).toMatchObject({ deletable: true });
    expect(await call('DELETE', 'providers/google')).toMatchObject({
      status: 400,
      body: { error: { reason: 'MAIL_PROVIDER_IN_USE' } },
    });
    expect(mail().providers).toHaveProperty('google');
  });

  describe('of a type another plugin registers', () => {
    const gateway = {
      type: 'crm-gateway',
      label: 'CRM gateway',
      capabilities: { receive: true, send: true },
      settings: [
        { name: 'server.host', label: 'Host', required: true },
        { name: 'server.port', label: 'Port', type: 'number', default: 8080 },
        { name: 'accessKey', label: 'Access key', type: 'secret' },
        {
          name: 'region',
          label: { key: 'region', ns: 'crm' },
          type: 'select',
          options: [{ value: 'eu', label: 'Europe' }],
        },
      ],
      validateConfig(config: { readonly server?: { readonly host?: string } }) {
        if (config.server?.host === 'refused') throw new Error('refused');
      },
      createAdapter: () => Promise.reject(new Error('unused')),
    } as unknown as MailProviderDefinition;
    const input = {
      name: 'crm',
      type: 'crm-gateway',
      settings: {
        'server.host': 'crm.example.com',
        'server.port': 8443,
        accessKey: 'fixture-access-key',
        region: 'eu',
      },
    };

    it('offers the type and stores its settings with its secret sealed and hidden', async () => {
      const { call, overview, mail, config } = await settings({
        register: (registry) => registry.register(gateway),
      });
      expect((await overview()).providerTypes).toEqual([
        { type: 'imap-smtp', label: 'IMAP / SMTP' },
        { type: 'gmail', label: 'Gmail' },
        {
          type: 'crm-gateway',
          label: 'CRM gateway',
          fields: gateway.settings,
        },
      ]);

      const created = await call('POST', 'providers', input);
      expect(created.status).toBe(201);
      expect(created.text).not.toContain('fixture-access-key');
      expect(created.body.data.settings).toEqual({
        values: {
          'server.host': 'crm.example.com',
          'server.port': 8443,
          region: 'eu',
        },
        secrets: { accessKey: true },
      });
      expect(mail().providers.crm).toEqual({
        type: 'crm-gateway',
        server: { host: 'crm.example.com', port: 8443 },
        accessKey: 'fixture-access-key',
        region: 'eu',
      });
      expect(
        config.requiresSealing('mail.providers.crm.accessKey', 'fixture'),
      ).toBe(true);

      const updated = await call('PATCH', 'providers/crm', {
        revision: (await overview()).configuration!.revision,
        settings: { 'server.port': null, region: null },
      });
      expect(updated.status).toBe(200);
      expect(mail().providers.crm).toEqual({
        type: 'crm-gateway',
        server: { host: 'crm.example.com' },
        accessKey: 'fixture-access-key',
      });
    });

    it('refuses undeclared, mistyped and missing settings and what the definition rejects', async () => {
      const { call, mail } = await settings({
        register: (registry) => registry.register(gateway),
      });
      for (const changes of [
        { other: 'x' },
        { 'server.port': 'high' },
        { region: 'mars' },
        { 'server.host': null },
        { 'server.host': 'refused' },
      ])
        expect(
          (
            await call('POST', 'providers', {
              ...input,
              settings: { ...input.settings, ...changes },
            })
          ).status,
        ).toBe(400);
      expect(
        (await call('POST', 'providers', { ...input, type: 'unknown' })).status,
      ).toBe(400);
      expect(mail().providers).not.toHaveProperty('crm');
    });

    it('takes a type registered once the store is attached, and refuses one it could not store', async () => {
      const { call, overview, registry } = await settings();
      registry.register(gateway);
      expect((await overview()).providerTypes).toHaveLength(3);
      expect((await call('POST', 'providers', input)).status).toBe(201);
      expect(() =>
        registry.register({
          ...gateway,
          type: 'broken',
          settings: [{ name: 'type', label: 'Type' }],
        }),
      ).toThrow('is reserved');
    });
  });

  it('changes the runtime settings at once, reporting where each value comes from', async () => {
    const { call, overview, mail } = await settings();
    const saved = await call('PATCH', 'runtime', {
      revision: '0',
      automaticSyncIntervalMinutes: 15,
      logRetentionDays: 0,
    });
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({
      automaticSyncIntervalMinutes: {
        value: 15,
        source: 'store',
        editable: true,
      },
      logRetentionDays: { value: 0, source: 'store' },
      syncBatchSize: { value: 150, source: 'environment' },
    });
    expect(saved.body.data.syncBatchSize).not.toHaveProperty('editable');
    expect(mail().automaticSyncIntervalMs).toBe(900_000);

    await call('PATCH', 'runtime', {
      revision: (await overview()).configuration!.revision,
      automaticSyncIntervalMinutes: null,
    });
    expect(mail().automaticSyncIntervalMs).toBe(300_000);
  });

  it('turns push on and off and changes the return page without answering the secret', async () => {
    const { call, overview, mail, config } = await settings();
    const patch = async (body: object) =>
      call('PATCH', 'runtime', {
        revision: (await overview()).configuration!.revision,
        ...body,
      });
    const { runtime } = await overview();
    for (const key of [
      'pushWebhookUrl',
      'pushWebhookSecretConfigured',
      'oauthReturnUrl',
    ] as const)
      expect(runtime[key].editable).toBe(true);
    expect(runtime.oauthCallbackUrl).not.toHaveProperty('editable');

    const secret = 'fixture-secret_'.repeat(3);
    const saved = await patch({
      pushWebhookUrl: 'https://app.example.com/main/mail/webhooks',
      pushWebhookSecret: secret,
      oauthReturnUrl: '/main/crm/mail',
    });
    expect(saved.status).toBe(200);
    expect(saved.text).not.toContain(secret);
    expect(saved.body.data).toMatchObject({
      pushWebhookSecretConfigured: { value: true },
      oauthReturnUrl: { value: '/main/crm/mail' },
    });
    expect(mail()).toMatchObject({
      pushWebhookSecret: secret,
      oauthReturnUrl: '/crm/mail',
    });
    expect(config.requiresSealing('mail.pushWebhookSecret', secret)).toBe(true);

    for (const invalid of [
      { pushWebhookUrl: 'http://app.example.com/mail/webhooks' },
      { pushWebhookSecret: 'short' },
      { oauthReturnUrl: '//evil.example.com' },
      { oauthReturnUrl: 'javascript:alert(1)' },
    ])
      expect((await patch(invalid)).status).toBe(400);

    expect(
      (await patch({ pushWebhookUrl: null, oauthReturnUrl: null })).status,
    ).toBe(200);
    expect(mail().pushWebhookUrl).toBeUndefined();
    expect((await overview()).runtime.oauthReturnUrl.value).toBe(
      '/main/me/mail',
    );
  });

  it('lets only people who manage Mail change settings, and nobody without a configuration store', async () => {
    const reader = await settings({ actions: ['read'] });
    expect((await reader.overview()).configuration).toEqual({
      revision: '0',
      storeEnabled: true,
      canManage: false,
    });
    expect((await reader.call('POST', 'providers', gmail)).status).toBe(403);

    const storeless = await settings({ store: false });
    expect((await storeless.overview()).configuration).toMatchObject({
      storeEnabled: false,
    });
    expect(await storeless.call('POST', 'providers', gmail)).toMatchObject({
      status: 400,
      body: { error: { reason: 'CONFIG_STORE_DISABLED' } },
    });
  });
});
