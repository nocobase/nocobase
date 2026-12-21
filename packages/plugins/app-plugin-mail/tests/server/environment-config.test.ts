import { describe, expect, it } from 'vitest';
import {
  AppConfig,
  buildVariablesManifest,
  defaultAppConfigs,
  defineAppConfig,
  envString,
  type AppConfigFactory,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-server/runtime';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import { environmentProvider } from '@nocobase/config/providers/env';
import {
  DEFAULT_MAIL_CONFIG,
  mailConfig,
  mailEnvironmentMappings,
  resolveMailConfig,
} from '../../server/config.js';
import packageMetadata from '../../package.json' with { type: 'json' };

const environment = {
  MAIL_OAUTH_CALLBACK_URL: '/mail/oauth/callback',
  MAIL_OAUTH_RETURN_URL: '/mailboxes/accounts',
  MAIL_AUTOMATIC_SYNC_INTERVAL_MS: '120000',
  MAIL_SYNC_BATCH_SIZE: '150',
  MAIL_PUSH_ENABLED: 'false',
  MAIL_PUSH_WEBHOOK_URL: 'https://example.test/hooks/mail',
  MAIL_PUSH_WEBHOOK_SECRET: 'fixture-private-webhook-secret',
  MAIL_GMAIL_PUSH_AUDIENCE: 'https://example.test/hooks/mail',
  MAIL_GMAIL_PUSH_SERVICE_ACCOUNT: 'push@project.iam.gserviceaccount.com',
  MAIL_JOBS: 'mailTasks',
  MAIL_LOG_RETENTION_DAYS: '30',
  MAIL_IMAP_SMTP_ALLOW_PLAINTEXT: 'true',
  MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS: 'relay.internal, 10.0.0.0/8',
};
async function configuration(
  env: Readonly<Record<string, string | undefined>> = {},
  overrides: Record<string, unknown> = {},
  factories: Record<string, AppConfigFactory> = { mail: mailConfig },
  legacy?: Readonly<Record<string, EnvironmentMapping>>,
) {
  const definition = defineAppRuntime({
    createAppConfig: () => {
      const config = new AppConfig().load({
        name: 'configuration-file',
        read: async () => ({ kind: 'map', value: overrides }),
      });
      if (legacy)
        config.load(
          environmentProvider(env, {
            name: 'legacy-environment',
            mappings: legacy,
          }),
        );
      return config;
    },
    defaultConfigs: defaultAppConfigs(factories),
    plugins: defineServerPlugins([]),
    serviceProviders: [],
    routes: [],
  });
  const runtime = await resolveAppRuntime(definition, {
    id: 'mail-env-test',
    appName: 'mail-env-test',
    basePath: '',
    mode: 'embedded',
    paths: { rootDir: process.cwd() },
    env,
    registerDisposer(): void {},
  });
  return runtime.config;
}

describe('Mail section environment integration', () => {
  it('limits runtime provider writes to supported fields and checks OAuth, quota and endpoint requirements', async () => {
    const config = await configuration();
    await config.attachStore({
      name: 'preview',
      shared: false,
      read: async () => ({ revision: '0', entries: {} }),
      write: async () => {
        throw new Error('Unexpected write');
      },
    });
    const preview = (
      value: object | string | boolean | number,
      path = 'mail.providers.primary',
    ) =>
      config.update([{ op: 'set', path, value }], {
        dryRun: true,
        expectedRevision: '0',
      });
    const oauth = {
      clientId: 'fixture-client',
      clientSecret: 'fixture-private',
    };
    const endpoint = { host: 'example.org', secure: true, port: 993 };
    for (const entry of [
      {
        type: 'gmail',
        ...oauth,
        quota: { unitsPerUserPerMinute: 10 },
        scopes: ['mail'],
      },
      { type: 'microsoft', ...oauth, tenant: 'common' },
      { type: 'imap-smtp', imap: endpoint, smtp: { ...endpoint, port: 465 } },
    ]) {
      await expect(preview(entry)).resolves.toMatchObject({
        takesEffect: 'now',
        pendingRestart: [],
      });
    }
    for (const entry of [
      { type: 'gmail' },
      { type: 'gmail', ...oauth, quota: { unitsPerUserPerMinute: 0 } },
      { type: 'microsoft', ...oauth, quota: { projectId: 'test' } },
      { type: 'imap-smtp', imap: endpoint },
      { type: 'other' },
    ]) {
      await expect(preview(entry)).rejects.toMatchObject({
        code: expect.stringMatching(/^CONFIG_/u),
      });
    }
    // Every wrong field is named, so whoever wrote it knows what to correct.
    const problems = async (
      value: object | string | boolean | number,
      path?: string,
    ) => {
      const error: unknown = await preview(value, path).then(
        () => undefined,
        (cause: unknown) => cause,
      );
      return (error as { issues: readonly { path: string }[] }).issues.map(
        (issue) => issue.path,
      );
    };
    expect(
      await problems({
        type: 'imap-smtp',
        imap: { ...endpoint, host: ' ' },
        smtp: { ...endpoint, port: 0 },
        sentCopyMode: 'both',
      }),
    ).toEqual(
      ['imap.host', 'smtp.port', 'sentCopyMode'].map(
        (field) => `mail.providers.primary.${field}`,
      ),
    );
    expect(
      await problems({ type: 'gmail', clientId: 'fixture-client' }),
    ).toEqual(['mail.providers.primary.clientSecret']);
    for (const field of [
      'pushWebhookUrl',
      'pushWebhookSecret',
      'oauthReturnUrl',
    ])
      for (const value of [false, 0, ''])
        await expect(preview(value, 'mail.' + field)).rejects.toMatchObject({
          code: expect.stringMatching(/^CONFIG_/u),
        });
    expect(await problems(false, 'mail.pushWebhookUrl')).toEqual([
      'mail.pushWebhookUrl',
    ]);
    const types = new Map(config.items().map((item) => [item.path, item.type]));
    expect(types.get('mail.pushWebhookUrl')).toBe('string');
    expect(types.get('mail.pushWebhookSecret')).toBe('string');
    expect(types.get('mail.pushEnabled')).toBe('boolean');
    for (const field of ['jobs', 'oauthCallbackUrl']) {
      await expect(preview('test', 'mail.' + field)).rejects.toMatchObject({
        code: 'CONFIG_PATH_NOT_WRITABLE',
      });
    }
    // Only the deployment loosens how IMAP and SMTP connections leave the server.
    for (const [field, value] of [
      ['allowPlaintext', true],
      ['allowedPrivateHosts', ['127.0.0.1']],
    ] as const)
      await expect(
        config.update(
          [
            {
              op: 'set',
              path: 'mail.imapSmtp.' + field,
              value: Array.isArray(value) ? [...value] : value,
            },
          ],
          { dryRun: true, expectedRevision: '0' },
        ),
      ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
    for (const host of ['127.0.0.1', '[::1]', '169.254.169.254', 'localhost'])
      expect(
        await problems({
          type: 'imap-smtp',
          imap: { ...endpoint, host },
          smtp: { ...endpoint, port: 465 },
        }),
      ).toEqual(['mail.providers.primary.imap.host']);
    for (const field of ['clientSecret', 'password', 'apiKey', 'secret'])
      expect(
        config.requiresSealing('mail.providers.primary.' + field, 'fixture'),
      ).toBe(true);
  });

  it('composes the actual factory, parses every variable and retains providers above file defaults', async () => {
    const providers = {
      google: {
        type: 'gmail',
        clientId: 'fixture-client',
        clientSecret: 'fixture-private-provider-secret',
      },
    };
    const config = await configuration(environment, {
      mail: { providers, syncBatchSize: 12, oauthReturnUrl: '/from-file' },
    });
    expect(config.get('mail')).toEqual({
      ...DEFAULT_MAIL_CONFIG,
      providers,
      oauthCallbackUrl: environment.MAIL_OAUTH_CALLBACK_URL,
      oauthReturnUrl: environment.MAIL_OAUTH_RETURN_URL,
      automaticSyncIntervalMs: 120000,
      syncBatchSize: 150,
      pushEnabled: false,
      pushWebhookUrl: environment.MAIL_PUSH_WEBHOOK_URL,
      pushWebhookSecret: environment.MAIL_PUSH_WEBHOOK_SECRET,
      gmailPushAudience: environment.MAIL_GMAIL_PUSH_AUDIENCE,
      gmailPushServiceAccount: environment.MAIL_GMAIL_PUSH_SERVICE_ACCOUNT,
      jobs: environment.MAIL_JOBS,
      logRetentionDays: 30,
      imapSmtp: {
        allowPlaintext: true,
        allowedPrivateHosts: ['relay.internal', '10.0.0.0/8'],
      },
    });
    expect(config.get('mail.mail')).toBeUndefined();
    expect(Object.keys(mailVariables(config)).sort()).toEqual(
      [...packageMetadata.nocobase.appConfig.environmentVariables].sort(),
    );
    expect(mailVariables(config)).toEqual(
      Object.fromEntries(
        Object.entries(mailEnvironmentMappings).map(([name, mapping]) => [
          name,
          mapping.path,
        ]),
      ),
    );
    expect(config.publicValues()).toEqual({});
    expect(config.publicPaths()).toEqual([]);
  });
  it('accepts an internal relay at runtime only when the deployment allows its address', async () => {
    const config = await configuration(
      {},
      { mail: { imapSmtp: { allowedPrivateHosts: ['10.0.0.0/8'] } } },
    );
    await config.attachStore({
      name: 'preview',
      shared: false,
      read: async () => ({ revision: '0', entries: {} }),
      write: async () => {
        throw new Error('Unexpected write');
      },
    });
    const preview = (host: string) =>
      config.update(
        [
          {
            op: 'set',
            path: 'mail.providers.relay',
            value: {
              type: 'imap-smtp',
              imap: { host, port: 143, secure: false },
              smtp: { host, port: 587, secure: false },
            },
          },
        ],
        { dryRun: true, expectedRevision: '0' },
      );
    await expect(preview('10.1.2.3')).resolves.toMatchObject({
      takesEffect: 'now',
    });
    await expect(preview('192.168.1.1')).rejects.toMatchObject({
      code: expect.stringMatching(/^CONFIG_/u),
    });
  });
  it('requires the Gmail push audience and service account together', async () => {
    const findings = async (mail: object) =>
      (await (await configuration({}, { mail })).validate()).filter((finding) =>
        finding.path.startsWith('mail.gmailPush'),
      );
    expect(
      await findings({ gmailPushAudience: 'https://example.test/hooks/mail' }),
    ).toEqual([
      expect.objectContaining({ path: 'mail.gmailPushServiceAccount' }),
    ]);
    expect(
      await findings({
        gmailPushServiceAccount: 'push@project.iam.gserviceaccount.com',
      }),
    ).toEqual([expect.objectContaining({ path: 'mail.gmailPushAudience' })]);
    expect(
      await findings({
        gmailPushAudience: 'https://example.test/hooks/mail',
        gmailPushServiceAccount: 'push@project.iam.gserviceaccount.com',
      }),
    ).toEqual([]);
  });
  it('preserves defaults with no variables, including undefined rather than fabricated values', async () => {
    expect((await configuration({ MAIL_JOBS: undefined })).get('mail')).toEqual(
      DEFAULT_MAIL_CONFIG,
    );
  });
  it('describes optional deployment variables without exposing private values', async () => {
    const config = await configuration(environment);
    const manifest = buildVariablesManifest({
      app: { name: 'mail-env-test' },
      variables: config.environmentVariableMappings(),
      defaults: config.layers().defaults,
    });
    const variables = manifest.variables.filter((entry) =>
      entry.name.startsWith('MAIL_'),
    );
    expect(variables).toHaveLength(Object.keys(environment).length);
    expect(variables.every((entry) => entry.required === false)).toBe(true);
    expect(
      variables.find((entry) => entry.name === 'MAIL_PUSH_WEBHOOK_SECRET'),
    ).toMatchObject({
      path: 'mail.pushWebhookSecret',
      secret: true,
      required: false,
    });
    expect(JSON.stringify(manifest)).not.toContain(
      environment.MAIL_PUSH_WEBHOOK_SECRET,
    );
  });
  it('derives legacy full paths without losing parser identity or metadata', () => {
    const mappings = mailConfig.rules?.env;
    if (!mappings) throw new Error('Mail section mappings must be present');
    for (const [name, mapping] of Object.entries(mappings)) {
      expect(mailEnvironmentMappings[name]).toEqual({
        ...mapping,
        path: `mail.${mapping.path}`,
      });
      expect(mailEnvironmentMappings[name].parse).toBe(mapping.parse);
    }
  });
  it('supports the old application-level provider alongside section rules', async () => {
    const old = await configuration(
      environment,
      {},
      { mail: defineAppConfig({ defaults: DEFAULT_MAIL_CONFIG }) },
      mailEnvironmentMappings,
    );
    const both = await configuration(
      environment,
      {},
      { mail: mailConfig },
      mailEnvironmentMappings,
    );
    expect(both.get('mail')).toEqual(old.get('mail'));
  });
  it('makes section priority explicit and lets wrappers preserve custom parsers', async () => {
    const custom = {
      ...mailEnvironmentMappings,
      MAIL_SYNC_BATCH_SIZE: {
        ...mailEnvironmentMappings.MAIL_SYNC_BATCH_SIZE,
        parse: () => 25,
      },
    };
    expect(
      (await configuration(environment, {}, { mail: mailConfig }, custom)).get(
        'mail.syncBatchSize',
      ),
    ).toBe(150);
    const wrapped = defineAppConfig({
      defaults: mailConfig,
      env: {
        ...mailConfig.rules?.env,
        MAIL_SYNC_BATCH_SIZE: {
          path: 'syncBatchSize',
          type: 'integer',
          parse: () => 25,
        },
      },
    });
    const result = await configuration(
      environment,
      {},
      { mail: wrapped },
      custom,
    );
    expect(result.get('mail.syncBatchSize')).toBe(25);
    expect(result.get('mail.oauthReturnUrl')).toBe('/mailboxes/accounts');
  });
  it('does not inherit section rules merely by calling the default-value function', async () => {
    const wrapper = defineAppConfig((runtime) => mailConfig(runtime));
    const result = await configuration(environment, {}, { mail: wrapper });
    expect(result.get('mail')).toEqual(DEFAULT_MAIL_CONFIG);
    expect(mailVariables(result)).toEqual({});
  });
  it.each(['', ' ', '1.5', 'invalid'])(
    'rejects invalid or empty integer values: %j',
    async (value) => {
      await expect(
        configuration({ MAIL_SYNC_BATCH_SIZE: value }),
      ).rejects.toThrow('Expected an integer');
    },
  );
  it.each([
    ['MAIL_SYNC_BATCH_SIZE', '0'],
    ['MAIL_SYNC_BATCH_SIZE', '201'],
    ['MAIL_AUTOMATIC_SYNC_INTERVAL_MS', '59999'],
    ['MAIL_AUTOMATIC_SYNC_INTERVAL_MS', '9007199254740992'],
  ])('keeps numeric boundary validation for %s=%s', async (name, value) => {
    const config = await configuration({ [name]: value });
    expect(() => resolveMailConfig(config.get('mail'))).toThrow();
  });
  it.each([{}, { MAIL_JOBS: 'mailTasks' }])(
    'rejects cross-section variable collisions even if unset: %j',
    async (env) => {
      await expect(
        configuration(
          env,
          {},
          {
            mail: mailConfig,
            other: defineAppConfig({
              defaults: {},
              env: { MAIL_JOBS: envString('jobs') },
            }),
          },
        ),
      ).rejects.toThrow(
        'Environment variable MAIL_JOBS is declared for both mail.jobs and other.jobs',
      );
    },
  );
});

/** The mail section's variables; the runtime also declares its own sections, such as `config`. */
function mailVariables(config: {
  sectionEnvironmentVariables(): Readonly<Record<string, string>>;
}): Record<string, string> {
  return Object.fromEntries(
    Object.entries(config.sectionEnvironmentVariables()).filter(([, path]) =>
      path.startsWith('mail.'),
    ),
  );
}
