import { createNotificationRegistry } from '@nocobase/app-plugin-notification';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, expect, it, vi } from 'vitest';
import { registerBuiltInNotificationProviders } from '../server/bootstrap.js';
import { SMS_ERROR_CODES } from '../server/sms/errors.js';

afterEach(() => vi.unstubAllGlobals());

it.each([
  [
    'feishu-webhook',
    'https://open.feishu.cn/open-apis/bot/v2/hook/test',
    { code: 0 },
  ],
  [
    'dingtalk-webhook',
    'https://oapi.dingtalk.com/robot/send?access_token=test',
    { errcode: 0 },
  ],
  [
    'wecom-webhook',
    'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test',
    { errcode: 0 },
  ],
] as const)(
  'validates, prepares and sends through the %s class',
  async (type, webhookUrl, response) => {
    const fetch = vi.fn(async () => Response.json(response));
    vi.stubGlobal('fetch', fetch);
    const registry = createNotificationRegistry();
    registerBuiltInNotificationProviders(registry);
    const config = {
      channels: {
        alerts: {
          type,
          webhookUrl,
          ...(type === 'wecom-webhook' ? {} : { secret: 'test-secret' }),
        },
      },
    };
    registry.validate(config);

    const runtime = await registry
      .channelType(type)!
      .create(
        { channelName: 'alerts', container: new ServiceContainer() },
        config.channels.alerts,
      );
    const validated = runtime.channel.validateMessage({
      title: 'Notice',
      text: 'Hello',
    });
    expect(validated.recipients).toEqual([{ webhook: true }]);
    const identity = {
      notificationId: 'notification',
      deliveryId: 'delivery',
      attemptId: 'attempt',
      signal: new AbortController().signal,
      deadline: new Date(Date.now() + 10000).toISOString(),
    };
    const message = await runtime.channel.prepare({
      ...identity,
      message: validated.message,
      recipient: validated.recipients[0],
      provider: { type },
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(await runtime.provider.send({ ...identity, message })).toEqual({
      status: 'accepted',
    });
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]).toEqual([
      expect.stringContaining(webhookUrl),
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-nocobase-delivery-id': 'delivery',
        }),
      }),
    ]);
  },
);

it('validates built-in class configuration before allocating transports', () => {
  const registry = createNotificationRegistry();
  registerBuiltInNotificationProviders(registry);
  for (const config of [
    { type: 'smtp', host: '', port: 25 },
    { type: 'resend', apiKey: '', from: 'test@example.com' },
    { type: 'feishu-webhook', webhookUrl: 'https://example.com' },
    { type: 'dingtalk-webhook', webhookUrl: 'https://example.com' },
    { type: 'wecom-webhook', webhookUrl: 'https://example.com' },
  ])
    expect(() =>
      registry.validate({ channels: { invalid: config } }),
    ).toThrow();
});

it('labels every built-in channel type and keeps the Resend brand name in every language', async () => {
  const { EmailChannel } = await import('../server/email/index.js');
  expect(EmailChannel.label).toMatchObject({ key: 'providers.email' });
  const { default: locales } = await import('../server/locales/index.js');
  for (const [locale, load] of Object.entries(locales)) {
    const { default: resource } = (await load()) as {
      default: { providers: { resend: string } };
    };
    expect([locale, resource.providers.resend]).toEqual([locale, 'Resend']);
  }
});

const describeError = (type: string, code?: string, category?: string) => {
  const registry = createNotificationRegistry();
  registerBuiltInNotificationProviders(registry);
  const guidance = registry
    .channelType(type)!
    .describeError({ code, category } as never);
  // The key names which guidance it is; the texts of every key are checked with the locales.
  return guidance && (guidance.summary as { readonly key: string }).key;
};

it.each([
  ['feishu-webhook', '19021', 'provider', 'webhook.signatureInvalid'],
  ['feishu-webhook', '19022', 'provider', 'webhook.ipNotAllowed'],
  ['feishu-webhook', '19024', 'provider', 'webhook.keywordMissing'],
  ['feishu-webhook', '9499', 'provider', 'webhook.messageInvalid'],
  ['feishu-webhook', '9499', 'rate_limit', 'webhook.rateLimited'],
  ['dingtalk-webhook', '310000', 'authentication', 'webhook.signatureInvalid'],
  ['dingtalk-webhook', '310000', 'content', 'webhook.keywordMissing'],
  ['dingtalk-webhook', '310000', 'configuration', 'webhook.ipNotAllowed'],
  ['dingtalk-webhook', '310000', 'provider', 'webhook.securityCheck'],
  ['dingtalk-webhook', '130101', 'rate_limit', 'webhook.rateLimited'],
  ['wecom-webhook', '93000', 'provider', 'webhook.webhookInvalid'],
  ['wecom-webhook', '45009', 'rate_limit', 'webhook.rateLimited'],
  // A code of another platform means nothing here, so its category decides.
  ['wecom-webhook', '19021', 'network', 'webhook.unreachable'],
  ['wecom-webhook', '404', 'configuration', 'webhook.webhookInvalid'],
  ['wecom-webhook', 'INVALID_PROVIDER_RESPONSE', 'provider', undefined],
  ['email', 'EAUTH', 'authentication', 'email.authFailed'],
  ['email', 'ESOCKET', 'network', 'email.connectionFailed'],
  ['smtp', 'ETLS', 'network', 'email.tlsFailed'],
  ['resend', 'validation_error', 'content', 'email.resendDomain'],
  ['resend', 'application_error', 'network', 'email.resendUnreachable'],
  ['email', undefined, 'recipient', 'email.addressRefused'],
  ['email', 'constructor', 'unknown', undefined],
  ['sms', 'SMS_SIGNATURE_INVALID', 'configuration', 'sms.signatureInvalid'],
  ['sms', 'OTHER', 'provider', undefined],
])('explains a %s failure %s (%s) as %s', (type, code, category, key) => {
  expect(describeError(type, code, category)).toBe(
    key && `errors.${key}.summary`,
  );
});

it('explains every SMS error code differently', () => {
  const keys = SMS_ERROR_CODES.map((code) => describeError('sms', code));
  expect(keys).not.toContain(undefined);
  expect(new Set(keys).size).toBe(SMS_ERROR_CODES.length);
});
