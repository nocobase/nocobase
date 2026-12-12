import { describe, expect, it, vi } from 'vitest';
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
