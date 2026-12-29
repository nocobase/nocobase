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
import { environmentProvider, envString } from '@nocobase/config/providers/env';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import {
  activeMailPush,
  mailConfig,
  type MailConfig,
} from '../../server/config.js';
import { gmailMailProviderDefinition } from '../../server/adapters/gmail/definition.js';
import { imapSmtpMailProviderDefinition } from '../../server/adapters/imap-smtp/definition.js';
import { createMailProviderRegistry } from '../../server/registry.js';
import { createMailSettingsProvider } from '../../server/settings-configuration.js';
import { MailProvidersService } from '../../server/services/providers.js';
import {
  mailProviderRegistryToken,
  mailRuntimeToken,
  mailServiceToken,
  mailStoreToken,
} from '../../server/tokens.js';
import { createMailPushWebhookRoutes } from '../../server/callbacks/push-webhook.js';
import type { GooglePushTokenVerifier } from '../../server/adapters/gmail/push-auth.js';
import type { MailStore } from '../../server/contracts/persistence.js';
import type { MailRuntimeService } from '../../server/contracts/service.js';
import type { MailService } from '../../server/types.js';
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
  granted = ['mail.admin/read', 'mail.settings/manage'],
  accounts = {},
  store = true,
  mail: deployed = {},
  locked,
  env = {},
}: {
  readonly granted?: readonly string[];
  readonly accounts?: Readonly<Record<string, number>>;
  readonly store?: boolean;
  /** The `mail` section of config.yml, beside the Provider `deployed`. */
  readonly mail?: {
    readonly providers?: object;
    readonly [key: string]: unknown;
  };
  /** `config.locked` in config.yml. */
  readonly locked?: readonly string[];
  readonly env?: Readonly<Record<string, string>>;
} = {}) {
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () =>
        new AppConfig()
          .load({
            name: 'configuration-file',
            read: async () => ({
              kind: 'map',
              value: {
                ...(locked ? { config: { locked: [...locked] } } : {}),
                app: { publicOrigin: 'https://app.example.com' },
                mail: {
                  ...deployed,
                  providers: {
                    ...deployed.providers,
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
          })
          // An application can map variables of its own, such as one Provider's secret.
          .load(
            environmentProvider(env, {
              name: 'application-environment',
              mappings: {
                ACME_GOOGLE_SECRET: envString(
                  'mail.providers.google.clientSecret',
                  { secret: true },
                ),
              },
            }),
          ),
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
      env: { MAIL_SYNC_BATCH_SIZE: '150', ...env },
      registerDisposer(): void {},
    },
  );
  const { config } = runtime;
  const container = new ServiceContainer();
  const registry = createMailProviderRegistry()
    .register(gmailMailProviderDefinition)
    .register(imapSmtpMailProviderDefinition);
  container.instance(mailProviderRegistryToken, registry);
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
        testMailAuthorization(async ({ resource, action }) =>
          granted.includes(`${resource.id}/${action}`),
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
  const app = {
    config,
    container,
    publicBasePath: '/main',
  } as unknown as AppPluginApplication;
  const router = new Hono().route('/', await mailApiRoutes.createRouter(app));
  const call = async (method: string, path: string, body?: unknown) => {
    if (method === 'POST' && body && typeof body === 'object')
      body = { revision: snapshot.revision, ...body };
    if (method === 'DELETE' && !path.includes('?'))
      path += '?revision=' + snapshot.revision;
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
  const patch = async (path: string, body: object) =>
    call('PATCH', path, {
      revision: (await overview()).configuration!.revision,
      ...body,
    });
  return { app, call, patch, overview, mail, config };
}

describe('Mail settings saved at runtime', () => {
  it('adds, changes and removes a Provider at once without ever answering its secret', async () => {
    const { call, overview, mail } = await settings();

    const created = await call('POST', 'providers', gmail);
    expect(created.status).toBe(201);
    expect(created.text).not.toContain(gmail.clientSecret);
    expect(created.body.data).toMatchObject({
      takesEffect: 'now',
      shadowed: [],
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

    expect((await call('DELETE', 'providers/google?revision=0')).status).toBe(
      409,
    );
    expect(
      (
        await call('POST', 'providers', {
          ...gmail,
          name: 'second',
          title: 'Other',
          revision: '0',
        })
      ).status,
    ).toBe(409);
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

  it('checks the revision and the configuration store even when nothing is to be saved', async () => {
    const { call, patch, overview, config } = await settings();
    const audited: unknown[] = [];
    config.setRuntimeHooks({ audit: (event) => void audited.push(event) });
    const requests = [
      ['providers/deployed', { sentFolder: 'Sent' }, 'now'],
      ['runtime', { syncBatchSize: 150 }, 'now'],
      ['runtime', { syncBatchSize: null }, 'shadowed'],
    ] as const;
    for (const [path, body, takesEffect] of requests) {
      expect(await patch(path, body)).toMatchObject({
        status: 200,
        body: { data: { takesEffect } },
      });
      expect(
        await call('PATCH', path, { ...body, revision: '9' }),
      ).toMatchObject({
        status: 409,
        body: { error: { reason: 'CONFIG_REVISION_CONFLICT' } },
      });
    }
    expect((await overview()).configuration!.revision).toBe('0');
    expect(audited).toEqual([]);

    const storeless = await settings({ store: false });
    for (const [path, body] of requests)
      expect(await storeless.patch(path, body)).toMatchObject({
        status: 400,
        body: { error: { reason: 'CONFIG_STORE_DISABLED' } },
      });
  });

  it('saves changes to a Provider from config.yml over it, and never deletes it', async () => {
    const { call, patch: change, overview, mail, config } = await settings();
    const patch = (body: object) => change('providers/deployed', body);
    expect((await overview()).providers[0]).toMatchObject({
      name: 'deployed',
      editable: true,
    });
    expect((await overview()).providers[0]).not.toHaveProperty('deletable');

    const changed = await patch({
      imap: { ...server, host: 'imap.new.example.com' },
      sentFolder: 'Outgoing',
    });
    expect(changed.status).toBe(200);
    expect(changed.body.data.settings).toMatchObject({
      imap: { host: 'imap.new.example.com' },
      sentFolder: 'Outgoing',
    });
    // Only what differs is stored, so the rest keeps following config.yml.
    expect(config.isStored('mail.providers.deployed.imap.port')).toBe(false);

    // `null` removes what was saved, returning to config.yml.
    const reset = await patch({ imap: server, sentFolder: null });
    expect(reset.body.data.settings.sentFolder).toBe('Sent');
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

  it('tells Providers without a title apart by the name people see instead', async () => {
    const { app, call, patch } = await settings();
    await patch('providers/deployed', { title: 'Gmail' });
    expect(
      await call('POST', 'providers', { ...gmail, name: 'gmail' }),
    ).toMatchObject({
      status: 409,
      body: { error: { reason: 'MAIL_PROVIDER_NAME_TAKEN' } },
    });
    const { name: _name, type: _type, ...fields } = gmail;
    const create = (given: { name: string; title?: string }) =>
      createMailSettingsProvider(
        app,
        { ...fields, type: 'gmail', ...given, revision: '0' },
        'admin',
      );
    await expect(create({ name: 'GMAIL' })).rejects.toMatchObject({
      field: 'name',
    });
    await expect(
      create({ name: 'google', title: 'gmail' }),
    ).rejects.toMatchObject({ field: 'title' });

    // Nobody chose a generated name, so it makes way instead of being refused.
    expect(
      await call('POST', 'providers', { ...fields, type: 'gmail' }),
    ).toMatchObject({ status: 201, body: { data: { name: 'gmail-2' } } });
    // With a title of its own, the name is not what people see.
    expect(
      (await call('POST', 'providers', { ...gmail, name: 'gmail', title: 'B' }))
        .status,
    ).toBe(201);
  });

  it('protects both servers while accounts are connected', async () => {
    const { patch } = await settings({ accounts: { deployed: 1 } });
    for (const protocol of ['imap', 'smtp']) {
      for (const edit of [
        { host: 'other.example.com' },
        { port: 1234 },
        { secure: false },
        { rejectUnauthorized: false },
      ]) {
        expect(
          await patch('providers/deployed', {
            [protocol]: { ...server, ...edit },
          }),
        ).toMatchObject({
          status: 400,
          body: { error: { reason: 'MAIL_PROVIDER_IN_USE' } },
        });
      }
    }
    expect(
      (await patch('providers/deployed', { imap: server, title: 'Personal' }))
        .status,
    ).toBe(200);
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

  it('accepts a verified Gmail push once the first secret is saved while the deployment keeps push on', async () => {
    const { app, patch, overview } = await settings({
      env: { MAIL_PUSH_ENABLED: 'true' },
      mail: {
        pushWebhookUrl: 'https://app.example.com/main/mail/webhooks',
        gmailPushAudience: 'https://app.example.com/main/mail/webhooks',
        gmailPushServiceAccount: 'push@project.iam.gserviceaccount.com',
        providers: {
          google: { ...gmail, pushTopicName: 'projects/p/topics/t' },
        },
      },
    });
    const account = {
      id: 'account-1',
      userId: 'user-1',
      provider: { type: 'gmail', name: 'google' },
      address: 'user@example.com',
      credentialReference: 'credential-1',
      scopes: [],
      status: 'active' as const,
    };
    app.container.instance(mailStoreToken, {
      findActiveAccountsForPush: async () => [account],
    } as unknown as MailStore);
    const schedulePushSyncBatch = vi.fn(async () => undefined);
    app.container.instance(mailRuntimeToken, {
      schedulePushSyncBatch,
    } as unknown as MailRuntimeService);
    const verify = vi.fn<GooglePushTokenVerifier>(async () => true);
    const webhook = await createMailPushWebhookRoutes({
      verifyGooglePushToken: verify,
    }).createRouter(app);
    const push = () =>
      webhook.request('/mail/webhooks/gmail/google', {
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
      });

    const before = (await overview()).runtime;
    expect(before.pushEnabled).toMatchObject({
      value: true,
      source: 'environment',
    });
    expect(before.pushWebhookSecretConfigured).toMatchObject({
      value: false,
      editable: true,
    });
    expect(before.gmailPushTokenVerified.value).toBe(true);
    // Push is not active without its secret, whatever the token says.
    expect((await push()).status).toBe(401);

    const saved = await patch('runtime', {
      pushWebhookSecret: 'fixture-secret_'.repeat(3),
    });
    expect(saved.status).toBe(200);
    expect((await push()).status).toBe(202);
    expect(verify).toHaveBeenCalledWith('Bearer token', {
      audience: 'https://app.example.com/main/mail/webhooks',
      serviceAccountEmail: 'push@project.iam.gserviceaccount.com',
    });
    expect(schedulePushSyncBatch).toHaveBeenCalledExactlyOnceWith([account]);
  });

  it('turns push on and off and changes the return page without answering the secret', async () => {
    const { patch: change, overview, mail, config } = await settings();
    const patch = (body: object) => change('runtime', body);
    const { runtime } = await overview();
    for (const key of [
      'pushEnabled',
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
      // Microsoft would send the deployment's secret to another origin.
      { pushWebhookUrl: 'https://attacker.example.net/mail/webhooks' },
      { pushWebhookSecret: 'short' },
      { oauthReturnUrl: '//evil.example.com' },
      { oauthReturnUrl: 'javascript:alert(1)' },
    ])
      expect((await patch(invalid)).status).toBe(400);

    expect(activeMailPush(mail())).toBeDefined();
    const off = await patch({ pushEnabled: false, oauthReturnUrl: null });
    expect(off.body.data).toMatchObject({
      pushEnabled: { value: false, source: 'store' },
      pushWebhookUrl: { value: 'https://app.example.com/main/mail/webhooks' },
    });
    expect(activeMailPush(mail())).toBeUndefined();
    expect((await overview()).runtime.oauthReturnUrl.value).toBe(
      '/main/mailboxes/accounts',
    );
  });

  it.each(['mail.providers.google', 'mail.providers.google.clientId'])(
    'refuses to delete a runtime Provider after the deployment locks %s',
    async (path) => {
      const locked: string[] = [];
      const { call, config, mail, overview } = await settings({ locked });
      expect((await call('POST', 'providers', gmail)).status).toBe(201);
      locked.push(path);
      await config.reload();
      const provider = (await overview()).providers.find(
        (item) => item.name === gmail.name,
      );
      expect(provider).not.toHaveProperty('deletable');
      expect(await call('DELETE', 'providers/google')).toMatchObject({
        status: 400,
        body: { error: { reason: 'CONFIG_PATH_NOT_WRITABLE' } },
      });
      expect(mail().providers.google.clientId).toBe(gmail.clientId);
    },
  );

  it('keeps what config.locked covers, telling which Providers and fields can still change', async () => {
    const google = { ...gmail, name: undefined };
    const all = await settings({
      locked: ['mail.providers', 'mail.pushEnabled'],
    });
    const overview = await all.overview();
    expect(overview.providerTypes).toEqual([]);
    expect(overview.providers[0]).not.toHaveProperty('editable');
    expect(overview.runtime.pushEnabled).not.toHaveProperty('editable');
    for (const refused of [
      await all.call('POST', 'providers', gmail),
      await all.patch('providers/deployed', { title: 'Mine' }),
      await all.patch('runtime', { pushEnabled: false }),
    ])
      expect(refused).toMatchObject({
        status: 400,
        body: { error: { reason: 'CONFIG_PATH_NOT_WRITABLE' } },
      });

    const some = await settings({
      mail: { providers: { google } },
      locked: ['mail.providers.google.clientId', 'mail.providers.fixed'],
    });
    const provider = (await some.overview()).providers.find(
      (item) => item.name === 'google',
    );
    expect(provider).toMatchObject({
      editable: true,
      readonlyFields: ['clientId'],
    });
    expect(
      (await some.patch('providers/google', { title: 'Sales' })).status,
    ).toBe(200);
    expect(
      (await some.patch('providers/google', { clientId: 'other' })).status,
    ).toBe(400);
    expect((await some.overview()).providerTypes).toHaveLength(2);
  });

  it('tells locked fields apart from the rest whether or not the deployment sets them', async () => {
    const google = { ...gmail, name: undefined };
    const viewOf = async (locked: readonly string[]) => {
      const app = await settings({ mail: { providers: { google } }, locked });
      const view = (await app.overview()).providers.find(
        (item) => item.name === 'google',
      )!;
      return { app, view };
    };
    // Everything config.yml sets is locked, yet the Provider can still be renamed or disabled.
    const { app, view } = await viewOf([
      'mail.providers.google.clientId',
      'mail.providers.google.clientSecret',
    ]);
    expect(view).toMatchObject({
      editable: true,
      readonlyFields: ['clientId', 'clientSecret'],
    });
    expect(
      (await app.patch('providers/google', { enabled: false })).status,
    ).toBe(200);
    // Fields nothing sets are locked all the same.
    expect(
      (
        await viewOf([
          'mail.providers.*.enabled',
          'mail.providers.google.quota',
        ])
      ).view.readonlyFields,
    ).toEqual(
      expect.arrayContaining([
        'enabled',
        'quota.projectId',
        'quota.unitsPerUserPerMinute',
        'quota.unitsPerProjectPerMinute',
      ]),
    );
    expect((await viewOf(['mail.providers.google'])).view).not.toHaveProperty(
      'editable',
    );
  });

  it('changes a Provider whose deployment uses settings the page would not save', async () => {
    const { patch, mail } = await settings({
      mail: {
        providers: {
          google: {
            ...gmail,
            name: undefined,
            type: 'gmail',
            tokenEndpoint: 'https://login.example.com/token',
          },
        },
      },
    });
    expect((await patch('providers/google', { enabled: false })).status).toBe(
      200,
    );
    expect(mail().providers.google).toMatchObject({
      enabled: false,
      tokenEndpoint: 'https://login.example.com/token',
    });
  });

  it('reports a saved value the environment still overrides, and never saves a copy of it', async () => {
    const { call, patch, overview, mail, config } = await settings({
      env: { ACME_GOOGLE_SECRET: 'fixture-environment-secret' },
      mail: {
        providers: { google: { ...gmail, name: undefined } },
      },
    });
    expect(
      (await overview()).providers.find((item) => item.name === 'google'),
    ).toMatchObject({ editable: true, readonlyFields: ['clientSecret'] });
    const saved = await patch('providers/google', {
      clientSecret: 'fixture-other-secret',
    });
    expect(saved.body.data).toMatchObject({
      takesEffect: 'shadowed',
      shadowed: [
        {
          path: 'mail.providers.google.clientSecret',
          variable: 'ACME_GOOGLE_SECRET',
        },
      ],
    });
    expect(saved.text).not.toContain('fixture-other-secret');
    expect(mail().providers.google.clientSecret).toBe(
      'fixture-environment-secret',
    );
    await patch('providers/google', { clientSecret: gmail.clientSecret });
    expect(config.isStored('mail.providers.google')).toBe(false);

    const batch = await patch('runtime', { syncBatchSize: 20 });
    expect(batch.body.data).toMatchObject({
      takesEffect: 'shadowed',
      syncBatchSize: {
        value: 150,
        source: 'environment',
        variable: 'MAIL_SYNC_BATCH_SIZE',
      },
    });
    // Asking for the default saves nothing, and still is not what the application uses.
    await patch('runtime', { syncBatchSize: null });
    expect(
      (await patch('runtime', { syncBatchSize: 100, logRetentionDays: 7 })).body
        .data,
    ).toMatchObject({
      takesEffect: 'shadowed',
      shadowed: [
        { path: 'mail.syncBatchSize', variable: 'MAIL_SYNC_BATCH_SIZE' },
      ],
      syncBatchSize: { value: 150 },
      logRetentionDays: { value: 7 },
    });
    expect(
      (await patch('runtime', { syncBatchSize: 150 })).body.data.takesEffect,
    ).toBe('now');
    // The environment alone never counts as a value to return to.
    await patch('runtime', { syncBatchSize: null });
    expect(config.isStored('mail.syncBatchSize')).toBe(false);
    expect((await call('DELETE', 'providers/google')).status).toBe(400);
  });

  it('replaces a different saved value when the given one is what the environment sets', async () => {
    const { patch, config } = await settings();
    const saved = () => config.layers({ redacted: false }).store;
    await patch('runtime', { syncBatchSize: 20 });
    // An edit of something else leaves it alone.
    await patch('runtime', { logRetentionDays: 7 });
    expect(saved()).toMatchObject({ mail: { syncBatchSize: 20 } });
    expect(
      (await patch('runtime', { syncBatchSize: 150 })).body.data,
    ).toMatchObject({
      takesEffect: 'shadowed',
      syncBatchSize: { value: 150, source: 'environment' },
    });
    expect(saved()).toMatchObject({ mail: { syncBatchSize: 150 } });
  });

  it('accepts a saved value sent back unchanged after the deployment locked it', async () => {
    const locked: string[] = [];
    const { patch, config } = await settings({ locked });
    const imap = { ...server, port: 1993 };
    await patch('providers/deployed', { imap });
    locked.push('mail.providers.deployed.imap.port');
    await config.reload();
    const saved = await patch('providers/deployed', {
      imap: { ...imap, host: 'imap.new.example.com' },
    });
    expect(saved).toMatchObject({
      status: 200,
      body: {
        data: {
          settings: { imap: { host: 'imap.new.example.com', port: 1993 } },
        },
      },
    });
  });

  it('keeps a secret from config.yml when it is sent back masked or unchanged', async () => {
    const { patch, mail, config } = await settings({
      mail: { providers: { google: { ...gmail, name: undefined } } },
    });
    const secret = 'mail.providers.google.clientSecret';
    for (const clientSecret of ['[redacted]', gmail.clientSecret]) {
      expect((await patch('providers/google', { clientSecret })).status).toBe(
        200,
      );
      expect(config.isStored(secret)).toBe(false);
    }
    await patch('providers/google', { clientSecret: 'fixture-new-secret' });
    await patch('providers/google', { clientSecret: '[redacted]' });
    expect(config.isStored(secret)).toBe(true);
    expect(mail().providers.google.clientSecret).toBe('fixture-new-secret');
  });

  it('returns runtime settings to config.yml, and turns off push it configures', async () => {
    const { patch, overview, mail, config } = await settings({
      mail: {
        oauthReturnUrl: '/from-file',
        logRetentionDays: 30,
        pushWebhookUrl: 'https://file.example.com/mail/webhooks',
        pushWebhookSecret: 'a'.repeat(32),
      },
    });
    await patch('runtime', {
      oauthReturnUrl: '/saved',
      logRetentionDays: 7,
      pushEnabled: false,
    });
    expect(activeMailPush(mail())).toBeUndefined();
    const reset = await patch('runtime', {
      oauthReturnUrl: null,
      logRetentionDays: null,
      pushEnabled: true,
    });
    expect(reset.body.data).toMatchObject({
      oauthReturnUrl: { value: '/main/from-file', source: 'config' },
      logRetentionDays: { value: 30, source: 'config' },
      pushEnabled: { value: true, source: 'default' },
    });
    expect(activeMailPush(mail())?.url).toBe(
      'https://file.example.com/mail/webhooks',
    );
    for (const path of ['oauthReturnUrl', 'logRetentionDays', 'pushEnabled'])
      expect(config.isStored(`mail.${path}`)).toBe(false);
    expect((await overview()).runtime.pushWebhookUrl.source).toBe('config');
  });

  it('lets only people who may configure Mail change settings, and nobody without a configuration store', async () => {
    // Retrying and cancelling jobs does not cover secrets and server addresses.
    const reader = await settings({
      granted: ['mail.admin/read', 'mail.admin/manage'],
    });
    expect((await reader.overview()).configuration).toEqual({
      revision: '0',
      storeEnabled: true,
      canManage: false,
    });
    for (const refused of [
      await reader.call('POST', 'providers', gmail),
      await reader.patch('providers/deployed', { enabled: false }),
      await reader.call('DELETE', 'providers/deployed'),
      await reader.patch('runtime', { pushEnabled: false }),
    ])
      expect(refused.status).toBe(403);

    const storeless = await settings({ store: false });
    expect((await storeless.overview()).configuration).toMatchObject({
      storeEnabled: false,
    });
    expect(await storeless.call('DELETE', 'providers/deployed')).toMatchObject({
      status: 400,
      body: { error: { reason: 'MAIL_PROVIDER_NOT_DELETABLE' } },
    });
    expect(await storeless.call('POST', 'providers', gmail)).toMatchObject({
      status: 400,
      body: { error: { reason: 'CONFIG_STORE_DISABLED' } },
    });
  });
});
