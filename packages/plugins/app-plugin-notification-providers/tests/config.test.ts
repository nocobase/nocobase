import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
  AppConfig,
  AppConfigInvalidError,
  buildVariablesManifest,
  envString,
  isSecret,
  type AppConfigFactory,
  type ConfigValidator,
} from '@nocobase/app-server/config';
import {
  defineMailChannelsConfig,
  type MailChannelsConfig,
} from '@nocobase/app-plugin-notification-providers/config';

async function snapshot(
  factory: AppConfigFactory<MailChannelsConfig>,
  environment: Record<string, string> = {},
) {
  const config = new AppConfig();
  await config.loadAll();
  config.mergeDefaults({ notification: await factory({} as never) });
  config.defineSections(new Map([['notification', factory.rules!]]));
  await config.loadSectionEnvironment(environment);
  return {
    value: config.get('notification'),
    issues: await config.validate(),
    public: config.publicValues(),
    variables: buildVariablesManifest({
      app: { name: 'synthetic' },
      variables: factory.rules?.env ?? {},
      defaults: {},
    }).variables,
  };
}

it.each([0, -1, 1.5, 501, 1, 500])(
  'validates live log settings with batch size %s',
  async (pruneBatchSize) => {
    const factory = defineMailChannelsConfig({
      defaults: { channels: {}, logs: { pruneBatchSize } },
    });
    for (const key of ['logs.retentionDays', 'logs.pruneBatchSize']) {
      expect(factory.rules?.writable).toContain(key);
      expect(factory.rules?.apply).toContainEqual(
        expect.objectContaining({ [key]: 'live' }),
      );
    }
    const { issues } = await snapshot(factory);
    expect(issues.map((issue) => issue.path)).toEqual(
      [1, 500].includes(pruneBatchSize)
        ? []
        : ['notification.logs.pruneBatchSize'],
    );
  },
);
describe('notification email configuration migration', () => {
  it.each([
    { type: 'smtp', host: 'localhost', port: 25, auth: { user: 'synthetic' } },
    { provider: 'resend', from: 'synthetic@example.test' },
  ])(
    'applies the default private credentials to system-email: %j',
    async (channel) => {
      const definition = {
        defaults: { channels: { 'system-email': channel } },
      };
      const environment = {
        SMTP_PASSWORD: 'synthetic-password',
        RESEND_API_KEY: 'synthetic-key',
      };
      const current = await snapshot(
        defineMailChannelsConfig(definition),
        environment,
      );
      expect(current.issues).toEqual([]);
      expect(current.public).toEqual({});
      expect(current.value).toMatchObject({
        channels: {
          'system-email': {
            auth: { pass: 'synthetic-password' },
            apiKey: 'synthetic-key',
          },
        },
      });
    },
  );

  const emailChannelIssues = (message: string) => [
    {
      level: 'error' as const,
      path: 'notification.channels.email',
      message,
    },
  ];

  it.each([
    { channels: {}, issues: [] },
    { channels: { email: { enabled: false } }, issues: [] },
    { channels: { email: { type: 'smtp', enabled: false } }, issues: [] },
    {
      channels: { email: { type: 'smtp', host: 'localhost', port: 25 } },
      issues: [],
    },
    {
      channels: { email: { provider: 'smtp', host: 'localhost', port: 25 } },
      issues: [],
    },
    {
      channels: {
        email: {
          type: 'smtp',
          provider: 'smtp',
          host: 'localhost',
          port: 25,
        },
      },
      issues: [],
    },
    {
      channels: {
        email: { type: 'smtp', host: 'synthetic-secret', port: 'invalid' },
      },
      issues: emailChannelIssues(
        'Invalid built-in email channel configuration.',
      ),
    },
    {
      channels: {
        email: {
          provider: 'resend',
          from: 'synthetic@example.test',
          apiKey: 'synthetic-key',
        },
      },
      issues: [],
    },
    {
      channels: { email: { type: 'resend', from: 'synthetic@example.test' } },
      issues: emailChannelIssues(
        'Invalid built-in email channel configuration.',
      ),
    },
    {
      channels: { email: { type: 'smtp', provider: 'resend', enabled: false } },
      issues: emailChannelIssues(
        'Channel type and provider must match when both are configured.',
      ),
    },
    {
      channels: { email: { type: ' smtp ' } },
      issues: emailChannelIssues(
        'Channel type must be a non-empty trimmed string.',
      ),
    },
    {
      channels: { email: { provider: 123 } },
      issues: emailChannelIssues(
        'Channel provider must be a non-empty trimmed string.',
      ),
    },
    {
      channels: {
        email: { provider: 'custom' },
        inbox: { type: 'in-app' },
      },
      issues: [],
    },
  ])(
    'preserves aliases, enabled rules, validation and private mappings: %j',
    async ({ channels, issues }) => {
      const definition = { defaults: { channels } };
      const current = await snapshot(defineMailChannelsConfig(definition));
      expect(current.public).toEqual({});
      expect(current.issues).toEqual(issues);
      expect(JSON.stringify(current.issues)).not.toContain('synthetic-secret');
      expect(current.variables).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'SMTP_PASSWORD',
            secret: true,
            required: false,
          }),
          expect.objectContaining({
            name: 'RESEND_API_KEY',
            secret: true,
            required: false,
          }),
        ]),
      );
    },
  );

  it('checks dynamic webhook and SMS entries while protecting the inbox', async () => {
    const config = new AppConfig();
    await config.loadAll();
    const factory = defineMailChannelsConfig({
      defaults: { channels: { inbox: { type: 'in-app' } } },
    });
    config.mergeDefaults({ notification: factory({} as never) });
    config.defineSections(new Map([['notification', factory.rules!]]));
    await config.attachStore({
      name: 'preview',
      shared: false,
      read: async () => ({ revision: '0', entries: {} }),
      write: async () => {
        throw new Error('Unexpected write');
      },
    });
    const preview = (path: string, value?: object | string | number) =>
      config.update(
        [
          value === undefined
            ? { op: 'unset', path }
            : { op: 'set', path, value },
        ],
        { dryRun: true, expectedRevision: '0' },
      );
    const webhook = {
      type: 'feishu-webhook',
      webhookUrl: 'https://open.feishu.cn/hook/fixture',
      secret: 'fixture-signature',
    };
    const channel = 'notification.channels.ops-feishu';
    await expect(preview(channel, webhook)).resolves.toMatchObject({
      takesEffect: 'now',
      pendingRestartAll: [],
    });
    await expect(
      preview(channel, {
        type: 'sms',
        service: 'tencent',
        signName: 'Example',
        templates: { code: { templateId: '1' } },
        tencent: {
          secretId: 'fixture-id',
          secretKey: 'fixture-key',
          sdkAppId: '1',
        },
      }),
    ).resolves.toMatchObject({ takesEffect: 'now' });
    await expect(
      preview(channel, { type: 'dingtalk-webhook' }),
    ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
    // A WeCom bot has no signing secret to save.
    const wecom = {
      type: 'wecom-webhook',
      webhookUrl: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=key',
    };
    await expect(preview(channel, wecom)).resolves.toMatchObject({
      takesEffect: 'now',
    });
    await expect(
      preview(channel, { ...wecom, secret: 'unused' }),
    ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
    await expect(
      preview(channel, { ...webhook, apiKey: 'unexpected' }),
    ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
    await expect(preview('notification.channels.inbox')).rejects.toMatchObject({
      code: 'CONFIG_PATH_NOT_WRITABLE',
    });
    await expect(
      preview('notification.channels.inbox', webhook),
    ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
    // Retries and rate limits are read on use: a saved value applies at once.
    await expect(
      preview('notification.retry.maxAttempts', 3),
    ).resolves.toMatchObject({ takesEffect: 'now' });
    await expect(
      preview('notification.rateLimits.channelTest.max', 5),
    ).resolves.toMatchObject({ takesEffect: 'now' });
    // The deployment chooses the job queue: a backend one process sees cannot serve several.
    await expect(preview('notification.jobs', 'custom')).rejects.toMatchObject({
      code: 'CONFIG_PATH_NOT_WRITABLE',
    });
  });

  it('rejects SMTP authentication when its password is missing', async () => {
    const current = await snapshot(
      defineMailChannelsConfig({
        defaults: {
          channels: {
            'system-email': {
              type: 'smtp',
              host: 'localhost',
              port: 2525,
              auth: { user: 'synthetic' },
            },
          },
        },
      }),
    );

    expect(current.issues).toEqual([
      {
        level: 'error',
        path: 'notification.channels.system-email',
        message: 'Invalid built-in email channel configuration.',
      },
    ]);
  });

  it.each([false, true])(
    'preserves custom env overrides and validator order (array=%s)',
    async (array) => {
      const validate = vi.fn<ConfigValidator<MailChannelsConfig>>(
        (_config, context) => context.warning('channels', 'Custom warning.'),
      );
      const definition = {
        defaults: { channels: { email: { type: 'smtp', port: 0 } } },
        env: {
          SMTP_PASSWORD: envString('channels.email.auth.pass', {
            required: true,
            secret: true,
          }),
          CUSTOM_HOST: envString('channels.email.host', { required: false }),
        },
        validate: array ? [validate] : validate,
      };
      const factory = defineMailChannelsConfig(definition);
      const environment = {
        SMTP_PASSWORD: 'synthetic-password',
        CUSTOM_HOST: 'localhost',
      };
      const current = await snapshot(factory, environment);
      expect(validate).toHaveBeenCalledOnce();
      expect(current.variables).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'SMTP_PASSWORD',
            path: 'channels.email.auth.pass',
            required: true,
            secret: true,
          }),
          expect.objectContaining({
            name: 'CUSTOM_HOST',
            required: false,
          }),
        ]),
      );
      expect(current.issues.map(({ message }) => message)).toEqual([
        'Invalid built-in email channel configuration.',
        'Custom warning.',
      ]);
      expect(current.value).toMatchObject({
        channels: { email: { auth: { pass: 'synthetic-password' } } },
      });
    },
  );

  it('rejects conflicting aliases on reload and keeps the running snapshot', async () => {
    const source = {
      notification: {
        channels: { inbox: { type: 'in-app', provider: 'in-app' } },
      },
    };
    const config = new AppConfig().load({
      name: 'notification-test',
      read: async () => ({ kind: 'map', value: source }),
    });
    await config.loadAll();
    const declaration = defineMailChannelsConfig({
      defaults: { channels: {} },
    });
    config.defineSections(new Map([['notification', declaration.rules!]]));
    source.notification.channels.inbox.provider = 'smtp';
    await expect(config.reload()).rejects.toBeInstanceOf(AppConfigInvalidError);
    expect(config.get('notification.channels.inbox')).toEqual({
      type: 'in-app',
      provider: 'in-app',
    });

    const invalid = new AppConfig().load({
      name: 'notification-invalid',
      read: async () => ({ kind: 'map', value: source }),
    });
    await invalid.loadAll();
    invalid.defineSections(new Map([['notification', declaration.rules!]]));
    expect(invalid.raw()).toEqual(source);
    expect(await invalid.validate()).toEqual([
      {
        level: 'error',
        path: 'notification.channels.inbox',
        message:
          'Channel type and provider must match when both are configured.',
      },
    ]);
  });

  it('redacts the credentials of channels under any name in every configuration view', async () => {
    const credentials = [
      'feishu-path-token-0001',
      'dingtalk-access-token-0002',
      'robot-signing-secret-0003',
      'smtp-password-0004',
      'resend-api-key-0005',
      'aliyun-access-key-id-0006',
      'aliyun-access-key-secret-0007',
      'tencent-secret-id-0008',
      'tencent-secret-key-0009',
      'dotted-feishu-token-0010',
      'dotted-access-key-id-0011',
    ];
    const channels = {
      'ops-feishu': {
        type: 'feishu-webhook',
        webhookUrl: `https://open.feishu.cn/open-apis/bot/v2/hook/${credentials[0]}`,
        secret: credentials[2],
      },
      'ops-dingtalk': {
        type: 'dingtalk-webhook',
        webhookUrl: `https://oapi.dingtalk.com/robot/send?access_token=${credentials[1]}`,
      },
      'billing-email': {
        type: 'smtp',
        host: 'localhost',
        port: 25,
        auth: { user: 'synthetic', pass: credentials[3] },
      },
      'billing-resend': {
        type: 'resend',
        from: 'synthetic@example.test',
        apiKey: credentials[4],
      },
      'login-sms': {
        type: 'sms',
        service: 'aliyun',
        signName: 'Example',
        templates: { code: { templateId: 'SMS_1' } },
        aliyun: {
          accessKeyId: credentials[5],
          accessKeySecret: credentials[6],
        },
        tencent: { secretId: credentials[7], secretKey: credentials[8] },
      },
      // A name with a dot is split into two path segments.
      'ops.cn': {
        type: 'feishu-webhook',
        webhookUrl: `https://open.feishu.cn/open-apis/bot/v2/hook/${credentials[9]}`,
      },
      'sms.backup': {
        type: 'sms',
        service: 'aliyun',
        signName: 'Example',
        templates: { code: { templateId: 'SMS_1' } },
        aliyun: { accessKeyId: credentials[10], accessKeySecret: 'k-0012' },
      },
    };
    const config = new AppConfig().load({
      name: 'notification-secrets',
      read: async () => ({
        kind: 'map',
        value: { notification: { channels } },
      }),
    });
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'notification',
          defineMailChannelsConfig({ defaults: { channels: {} } }).rules!,
        ],
      ]),
    );
    expect(await config.validate()).toEqual([]);
    const shown = JSON.stringify([
      config.desired(),
      config.items(),
      config.publicValues(),
    ]);
    for (const credential of credentials)
      expect(shown).not.toContain(credential);
    // `nocobase config get` asks the same section rules for each path it reads.
    const rules = {
      secret: defineMailChannelsConfig({ defaults: { channels: {} } }).rules!
        .secret!,
    };
    for (const path of [
      'channels.ops.cn.webhookUrl',
      'channels.sms.backup.aliyun.accessKeyId',
      'channels.a.b.c.tencent.secretId',
    ])
      expect(isSecret(rules, path)).toBe(true);
    expect(isSecret(rules, 'channels.ops.cn.type')).toBe(false);
    expect(config.desired()).toMatchObject({
      notification: {
        channels: {
          // Ordinary settings stay readable.
          'sms.backup': { service: 'aliyun', signName: 'Example' },
          'ops-feishu': { webhookUrl: '[redacted]', secret: '[redacted]' },
          'login-sms': {
            service: 'aliyun',
            aliyun: { accessKeyId: '[redacted]' },
            tencent: { secretId: '[redacted]' },
          },
        },
      },
    });
  });

  it.each([
    {
      channel: {
        type: 'feishu-webhook',
        webhookUrl: 'https://open.feishu.cn/open-apis/bot/v2/hook/token',
        secret: 123456,
      },
      message: 'secret must be a non-empty string.',
    },
    {
      channel: {
        type: 'dingtalk-webhook',
        webhookUrl: 'https://example.com/robot/send?access_token=token',
      },
      message: 'Provider URL host "example.com" is not allowed.',
    },
    {
      channel: {
        type: 'dingtalk-webhook',
        webhookUrl: 'https://oapi.dingtalk.com:8443/robot/send',
      },
      message: 'Provider URL must not set a port.',
    },
    {
      channel: { type: 'feishu-webhook' },
      message: 'webhookUrl is required.',
    },
  ])(
    'rejects an invalid IM channel before it starts: $message',
    async ({ channel, message }) => {
      const current = await snapshot(
        defineMailChannelsConfig({ defaults: { channels: { im: channel } } }),
      );
      expect(current.issues).toEqual([
        { level: 'error', path: 'notification.channels.im', message },
      ]);
    },
  );
});

/**
 * Runs the real `nocobase` command line in an application whose `notification` section is this plugin's and whose
 * configuration store holds credentials too, so reads and exports are checked the way an operator would see them.
 */
describe('notification channel credentials on the command line', () => {
  const run = promisify(execFile);
  const packageRoot = path.resolve(import.meta.dirname, '..');
  const cli = path.join(
    path.dirname(
      createRequire(import.meta.url).resolve('@nocobase/app-cli/package.json'),
    ),
    'bin',
    'run.js',
  );
  const directories: string[] = [];
  afterAll(async () => {
    for (const directory of directories)
      await rm(directory, { recursive: true, force: true });
  });

  async function application(): Promise<string> {
    const root = await mkdtemp(
      path.join(os.tmpdir(), 'nocobase-notification-cli-'),
    );
    directories.push(root);
    await mkdir(path.join(root, 'server'));
    // The application resolves the framework from this package's dependencies.
    await symlink(
      path.join(packageRoot, 'node_modules'),
      path.join(root, 'node_modules'),
    );
    const config = pathToFileURL(
      path.join(packageRoot, 'server', 'email', 'config.ts'),
    ).href;
    await writeFile(
      path.join(root, 'package.json'),
      JSON.stringify({
        name: 'notification-cli-fixture',
        private: true,
        type: 'module',
        nocobase: { templateKind: 'app' },
      }),
    );
    await writeFile(
      path.join(root, 'server', 'runtime.ts'),
      [
        "import { AppConfig, defaultAppConfigs } from '@nocobase/app-server/config';",
        "import { defineServerPlugins } from '@nocobase/app-server/plugins';",
        "import { defineAppRuntime } from '@nocobase/app-server/runtime';",
        "import { defineSecretsConfig } from '@nocobase/app-server/secrets';",
        `import { defineMailChannelsConfig } from ${JSON.stringify(config)};`,
        'export default defineAppRuntime({',
        "  deploymentRootDir: '.',",
        "  createAppConfig: (context) => new AppConfig().loadFile(context.paths.root('config.yml')),",
        '  defaultConfigs: defaultAppConfigs({',
        '    notification: defineMailChannelsConfig({ defaults: { channels: {} } }),',
        '    secrets: defineSecretsConfig(),',
        '  }),',
        '  plugins: defineServerPlugins([]),',
        '  serviceProviders: [],',
        '  routes: [],',
        '});',
        '',
      ].join('\n'),
    );
    await writeFile(
      path.join(root, 'server', 'app.ts'),
      [
        "import { configStoreRegistryToken } from '@nocobase/app-server/config';",
        "import { createAppFromRuntime } from '@nocobase/app-server/runtime';",
        "import { SecretsProvider } from '@nocobase/app-server/secrets';",
        "import { ServiceProvider } from '@nocobase/service-provider';",
        '',
        'const entries = {',
        "  'notification.channels.ops-feishu.webhookUrl': 'https://open.feishu.cn/open-apis/bot/v2/hook/store-marker-token',",
        "  'notification.channels.login-sms.aliyun.accessKeyId': 'store-marker-access-key-id',",
        '};',
        '',
        '/** A store that already holds credentials, standing in for the database store. */',
        'class FixtureStoreProvider extends ServiceProvider {',
        "  name = 'fixture/store';",
        '  register() {',
        "    this.app.container.resolve(configStoreRegistryToken).register('fixture', () => ({",
        "      name: 'fixture',",
        '      shared: false,',
        "      read: async () => ({ revision: '1', entries }),",
        "      write: async () => { throw new Error('The fixture store is read-only.'); },",
        '    }));',
        '  }',
        '}',
        '',
        'export function createApp(runtime) {',
        '  const app = createAppFromRuntime(runtime);',
        '  app.addServiceProvider(SecretsProvider);',
        '  app.addServiceProvider(FixtureStoreProvider);',
        '  return app;',
        '}',
        '',
      ].join('\n'),
    );
    await writeFile(
      path.join(root, 'config.yml'),
      [
        'notification:',
        '  channels:',
        '    ops-feishu:',
        '      type: feishu-webhook',
        '      webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/file-marker-token',
        '      secret: file-marker-signing',
        '    ops.cn:',
        '      type: dingtalk-webhook',
        '      webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=file-marker-dotted',
        '    login-sms:',
        '      type: sms',
        '      service: aliyun',
        '      signName: Example',
        '      templates:',
        '        code:',
        '          templateId: SMS_1',
        '      aliyun:',
        '        accessKeyId: file-marker-access-key-id',
        '        accessKeySecret: file-marker-access-key-secret',
        'config:',
        '  store:',
        '    type: fixture',
        '',
      ].join('\n'),
    );
    return root;
  }

  async function nocobase(
    root: string,
    argv: readonly string[],
    environment: Record<string, string> = {},
  ): Promise<{ stdout: string; json: Record<string, unknown> }> {
    const { stdout } = await run(process.execPath, [cli, ...argv, '--json'], {
      cwd: root,
      env: { ...process.env, ...environment },
    }).catch((error: { stdout?: string; stderr?: string }) => {
      throw new Error(
        `nocobase ${argv.join(' ')} failed: ${error.stdout ?? ''}${error.stderr ?? ''}`,
      );
    });
    return { stdout, json: JSON.parse(stdout) as Record<string, unknown> };
  }

  it('shows no channel credential in plain text when reading or exporting the configuration', async () => {
    const root = await application();
    const keys = { SECRETS_KEYS: `1:${'a1b2c3d4'.repeat(8)}` };

    const read = await nocobase(root, ['config', 'get', 'notification'], keys);
    expect(read.json).toMatchObject({ status: 'success' });
    expect(read.stdout).not.toMatch(/marker/u);
    expect(read.stdout).toContain('[redacted]');
    const listed = await nocobase(root, ['config', 'list'], keys);
    expect(listed.json).toMatchObject({ status: 'success' });
    expect(listed.stdout).not.toMatch(/marker/u);

    // An export seals sensitive entries with the secrets keys, or leaves them out without any; neither shows them.
    const sealed = await nocobase(root, ['config', 'store', 'export'], keys);
    expect(sealed.stdout).not.toMatch(/marker/u);
    expect(sealed.json).toMatchObject({
      result: {
        data: {
          sealed: {
            'notification.channels.ops-feishu.webhookUrl': expect.any(String),
            'notification.channels.login-sms.aliyun.accessKeyId':
              expect.any(String),
          },
        },
      },
    });
    const omitted = await nocobase(root, ['config', 'store', 'export']);
    expect(omitted.stdout).not.toMatch(/marker/u);
    expect(omitted.json).toMatchObject({
      result: {
        data: {
          sealed: {},
          omitted: expect.arrayContaining([
            'notification.channels.ops-feishu.webhookUrl',
            'notification.channels.login-sms.aliyun.accessKeyId',
          ]),
        },
      },
    });
  }, 60_000);
});
