import {
  assertMailerReference,
  type MailersConfig,
} from '@nocobase/app-server/mailers/config';
import { validateEmailChannelReference } from './reference-config.js';
import { isMailChannelConfig } from '@nocobase/mailer/config';
import { validateSmsChannelConfig } from '../sms/config.js';
import type { SmsChannelConfig } from '../sms/types.js';
import {
  validateDingTalkWebhookConfig,
  validateFeishuWebhookConfig,
  validateWeComWebhookConfig,
} from '../im/config.js';
import {
  defineAppConfig,
  resolveChannelType,
  envString,
  type AppConfigDefinition,
  type AppConfigFactory,
  type ConfigValidator,
} from '@nocobase/app-server/config';

export interface MailChannelsConfig {
  readonly logs?: {
    readonly pruneBatchSize?: number;
    readonly retentionDays?: number;
  };
  readonly channels: Readonly<Record<string, unknown>>;
}

export const validateMailChannels: ConfigValidator<MailChannelsConfig> = (
  config,
  context,
) => {
  const batch = config.logs?.pruneBatchSize;
  if (
    batch !== undefined &&
    (!Number.isInteger(batch) || batch < 1 || batch > 500)
  )
    context.error('logs.pruneBatchSize', 'must be an integer from 1 to 500.');
  for (const [name, channel] of Object.entries(config.channels ?? {})) {
    if (!channel || typeof channel !== 'object') continue;
    if (
      Reflect.get(channel, 'enabled') === false &&
      Reflect.get(channel, 'type') === undefined &&
      Reflect.get(channel, 'provider') === undefined
    )
      continue;
    try {
      const normalized = normalizeChannel(channel);
      const stored = context.isStored?.('channels.' + name);
      if (
        stored &&
        'enabled' in channel &&
        typeof channel.enabled !== 'boolean'
      )
        throw new Error('Channel enabled must be a boolean.');
      if (Reflect.get(normalized, 'provider') === 'email') {
        validateEmailChannelReference(
          normalized as unknown as import('./reference-config.js').EmailChannelReferenceConfig,
        );
        if (Reflect.get(channel, 'enabled') !== false && context.get) {
          const mailers = (context.get('mailers') ?? {}) as MailersConfig;
          assertMailerReference(
            mailers,
            Reflect.get(channel, 'mailer') ?? mailers.default,
            `notification.channels.${name}.mailer`,
          );
        }
        continue;
      }
      if ('mailer' in channel)
        throw new Error('Inline channels cannot include a mailer reference.');
      if (!stored && Reflect.get(channel, 'enabled') === false) continue;
      const provider: unknown = Reflect.get(normalized, 'provider');
      if (provider === 'sms') {
        const sms = normalized as unknown as SmsChannelConfig;
        if (stored && sms.service !== 'aliyun' && sms.service !== 'tencent')
          throw new Error('Select a supported SMS service.');
        validateSmsChannelConfig(sms);
        continue;
      }
      if (provider === 'wecom-webhook') {
        validateWeComWebhookConfig(normalized);
        continue;
      }
      if (provider === 'feishu-webhook') {
        validateFeishuWebhookConfig(normalized);
        continue;
      }
      if (provider === 'dingtalk-webhook') {
        validateDingTalkWebhookConfig(normalized);
        continue;
      }
      if (
        (provider === 'smtp' || provider === 'resend') &&
        !isMailChannelConfig(normalized)
      )
        context.error(
          `channels.${name}`,
          'Invalid built-in email channel configuration.',
        );
    } catch (error) {
      context.error(
        `channels.${name}`,
        error instanceof Error ? error.message : String(error),
      );
    }
  }
};

function normalizeChannel(channel: object): object {
  const type: unknown = Reflect.get(channel, 'type');
  const provider: unknown = Reflect.get(channel, 'provider');
  return { ...channel, provider: resolveChannelType({ type, provider }) };
}

/**
 * `app.config.items()` and `nocobase config get` redact credentials for every channel. Store exports seal or omit them.
 * A webhook URL is a credential, because its path or query carries the robot's token. `*.**` matches a
 * channel name of one or more segments, since a name such as `ops.cn` is split at its dot.
 */
export const MAIL_CHANNEL_SECRET_PATHS: readonly string[] = [
  'channels.*.**.webhookUrl',
  'channels.*.**.secret',
  'channels.*.**.auth.pass',
  'channels.*.**.apiKey',
  'channels.*.**.aliyun.accessKeyId',
  'channels.*.**.aliyun.accessKeySecret',
  'channels.*.**.tencent.secretId',
  'channels.*.**.tencent.secretKey',
];

/** Log retention, delivery retries and per-person rate limits, which Settings › Notifications › Runtime settings edits. */
export const MAIL_CHANNEL_RUNTIME_PATHS: readonly string[] = [
  'logs.retentionDays',
  'logs.pruneBatchSize',
  'retry.maxAttempts',
  'retry.intervalMs',
  ...[
    'channelTest',
    'deliveryRetry',
    'kindPreview',
    'preferencesUpdate',
  ].flatMap((action) => [
    `rateLimits.${action}.max`,
    `rateLimits.${action}.windowMs`,
  ]),
];

/** Declare the existing notification section without installing any notification plugin. */
export function defineMailChannelsConfig<T extends MailChannelsConfig>(
  definition: AppConfigDefinition<T>,
): AppConfigFactory<T> {
  const extra: readonly ConfigValidator<T>[] = definition.validate
    ? Array.isArray(definition.validate)
      ? (definition.validate as readonly ConfigValidator<T>[])
      : [definition.validate as ConfigValidator<T>]
    : [];
  return defineAppConfig<T>({
    ...definition,
    validate: [validateMailChannels, ...extra],
    dynamicEntries: {
      'channels.*': {
        keyPattern: '^[A-Za-z][A-Za-z0-9_-]*$',
        protected: ['inbox'],
      },
    },
    variants: {
      'channels.*': {
        by: 'type',
        fields: {
          email: ['enabled', 'mailer'],
          smtp: [
            'enabled',
            'host',
            'port',
            'secure',
            'auth',
            'from',
            'replyTo',
          ],
          resend: ['enabled', 'apiKey', 'from', 'replyTo'],
          sms: [
            'enabled',
            'service',
            'signName',
            'templates',
            'aliyun',
            'tencent',
          ],
          'feishu-webhook': ['enabled', 'webhookUrl', 'secret'],
          'dingtalk-webhook': ['enabled', 'webhookUrl', 'secret'],
          'wecom-webhook': ['enabled', 'webhookUrl'],
          'web-push': ['enabled'],
        },
        aliases: Object.fromEntries(
          [
            'email',
            'smtp',
            'resend',
            'sms',
            'feishu-webhook',
            'dingtalk-webhook',
            'wecom-webhook',
            'web-push',
          ].map((type) => [type, { provider: 'type' }]),
        ),
      },
    },
    writable: [
      'type',
      'enabled',
      'mailer',
      'host',
      'port',
      'secure',
      'auth.user',
      'auth.pass',
      'from',
      'replyTo',
      'apiKey',
      'webhookUrl',
      'secret',
      'service',
      'signName',
      'templates.*.templateId',
      'templates.*.params.*',
      'aliyun.accessKeyId',
      'aliyun.accessKeySecret',
      'aliyun.endpoint',
      'aliyun.regionId',
      'tencent.secretId',
      'tencent.secretKey',
      'tencent.sdkAppId',
      'tencent.region',
      'tencent.endpoint',
    ]
      .map((field) => 'channels.*.' + field)
      .concat(
        MAIL_CHANNEL_RUNTIME_PATHS,
        definition.writable === true ? ['**'] : definition.writable || [],
      ),
    // Channels, retries and rate limits are read on every use: a changed channel is rebuilt for its next delivery.
    apply: {
      '*': 'restart',
      'channels.**': 'live',
      ...Object.fromEntries(
        MAIL_CHANNEL_RUNTIME_PATHS.map((path) => [path, 'live' as const]),
      ),
    },
    liveMode: 'read-on-use',
    secret: [...MAIL_CHANNEL_SECRET_PATHS, ...(definition.secret ?? [])],
    env: {
      SMTP_PASSWORD: envString('channels.system-email.auth.pass', {
        secret: true,
        required: false,
      }),
      RESEND_API_KEY: envString('channels.system-email.apiKey', {
        secret: true,
        required: false,
      }),
      // Private SMS credentials and the signature of the conventional `system-sms` channel.
      SMS_ALIYUN_ACCESS_KEY_ID: envString(
        'channels.system-sms.aliyun.accessKeyId',
        { secret: true, required: false },
      ),
      SMS_ALIYUN_ACCESS_KEY_SECRET: envString(
        'channels.system-sms.aliyun.accessKeySecret',
        { secret: true, required: false },
      ),
      SMS_TENCENT_SECRET_ID: envString('channels.system-sms.tencent.secretId', {
        secret: true,
        required: false,
      }),
      SMS_TENCENT_SECRET_KEY: envString(
        'channels.system-sms.tencent.secretKey',
        { secret: true, required: false },
      ),
      SMS_SIGN_NAME: envString('channels.system-sms.signName', {
        required: false,
      }),
      ...definition.env,
    },
  });
}
