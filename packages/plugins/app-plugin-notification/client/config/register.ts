/**
 * The `notification` section of System settings › Application configuration, registered through
 * `configFormRegistryToken` when the application configuration plugin is installed: its category, titles, the channel
 * types with their guidance and row summaries, and a panel that sets the built-in channels apart from those added
 * online. The panel is loaded only when the section is opened.
 */
import type { ServiceContainer } from '@nocobase/service-provider';
import {
  configFormRegistryToken,
  type ConfigFieldRegistration,
  type ConfigFormText,
  type ConfigNamedEntrySummaryInput,
} from '@nocobase/app-client/config';

import { NOTIFICATION_NAMESPACE } from '../text.js';
import { CHANNEL_ICONS } from './icons.js';

export const NOTIFICATION_CHANNELS_PATH = 'notification.channels';

const text = (key: string): ConfigFormText => ({
  ns: NOTIFICATION_NAMESPACE,
  key: `configForms.${key}`,
});

const field = (key: string, description = false): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  ...(description ? { description: text(`fields.${key}.description`) } : {}),
});

/** A value a summary may show: never a secret, which the list sends as `[redacted]`. */
function shown(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value && value !== '[redacted]'
    ? value
    : undefined;
}

const join = (parts: readonly (string | undefined)[]): string | undefined =>
  parts.filter(Boolean).join(' · ') || undefined;

/** What a channel's row says about it, from its type's settings; never a credential. */
function describeChannel(
  variant: string | undefined,
  values: ConfigNamedEntrySummaryInput['values'],
): string | undefined {
  switch (variant) {
    case 'email': {
      const mailer = shown(values.mailer);
      return mailer ? `→ mailers.${mailer}` : undefined;
    }
    case 'smtp': {
      const host = shown(values.host);
      const port = shown(values.port);
      return join([
        host ? `${host}${port ? `:${port}` : ''}` : undefined,
        shown(values.from),
      ]);
    }
    case 'resend':
      return shown(values.from);
    case 'sms': {
      const templates = [
        ...new Set(
          Object.keys(values)
            .filter((path) => path.startsWith('templates.'))
            .map((path) => path.split('.')[1]),
        ),
      ];
      return join([
        shown(values.service),
        shown(values.signName),
        templates.length ? templates.join(', ') : undefined,
      ]);
    }
    case 'feishu-webhook':
    case 'dingtalk-webhook':
    case 'wecom-webhook':
      // The URL carries the bot's token and the secret signs requests: only whether one is set.
      return join([
        'Webhook',
        values.secret !== undefined && values.secret !== ''
          ? 'HMAC-SHA256'
          : undefined,
      ]);
    default:
      return undefined;
  }
}

/** Setting values and product names only, so a summary reads the same in every language. */
export function summarizeChannel({
  variant,
  values,
}: ConfigNamedEntrySummaryInput): string | undefined {
  return join([
    describeChannel(variant, values),
    values.enabled === false ? 'enabled: false' : undefined,
  ]);
}

const ENABLED = { enabled: field('enabled', true) };
const WEBHOOK = {
  ...ENABLED,
  webhookUrl: field('webhookUrl', true),
  secret: field('secret', true),
};
const MAIL = {
  ...ENABLED,
  from: field('from', true),
  replyTo: field('replyTo'),
};

const VARIANTS: Readonly<
  Record<string, Readonly<Record<string, ConfigFieldRegistration>>>
> = {
  email: { ...ENABLED, mailer: field('mailer', true) },
  smtp: {
    ...MAIL,
    host: field('host'),
    port: field('port'),
    secure: field('secure', true),
    'auth.user': field('authUser'),
    'auth.pass': field('authPass', true),
  },
  resend: { ...MAIL, apiKey: field('apiKey', true) },
  sms: {
    ...ENABLED,
    service: field('service', true),
    signName: field('signName', true),
    'templates.*.templateId': field('templateId', true),
    'templates.*.params.*': field('templateParam', true),
    'aliyun.accessKeyId': field('aliyunAccessKeyId'),
    'aliyun.accessKeySecret': field('aliyunAccessKeySecret'),
    'aliyun.endpoint': field('aliyunEndpoint'),
    'aliyun.regionId': field('aliyunRegionId'),
    'tencent.secretId': field('tencentSecretId'),
    'tencent.secretKey': field('tencentSecretKey'),
    'tencent.sdkAppId': field('tencentSdkAppId', true),
    'tencent.endpoint': field('tencentEndpoint'),
    'tencent.region': field('tencentRegion'),
  },
  'feishu-webhook': WEBHOOK,
  'dingtalk-webhook': WEBHOOK,
  'wecom-webhook': WEBHOOK,
};

/** Registers the section when the configuration page is installed; returns a function that removes it again. */
export function registerNotificationConfigForms(
  container: ServiceContainer,
): () => void {
  if (!container.has(configFormRegistryToken)) return () => undefined;
  const registry = container.resolve(configFormRegistryToken);
  const removals = [
    registry.sections.register({
      section: 'notification',
      category: 'business',
      title: text('section.title'),
      description: text('section.description'),
      lazy: () => import('./notification-config-section.js'),
      fields: { channels: { title: text('section.channels') } },
    }),
    ...Object.entries(VARIANTS).map(([variant, fields]) =>
      registry.variants.register({
        path: NOTIFICATION_CHANNELS_PATH,
        variant,
        title: text(`variants.${variant}.title`),
        description: text(`variants.${variant}.description`),
        hint: text(`variants.${variant}.hint`),
        ...(CHANNEL_ICONS[variant] ? { icon: CHANNEL_ICONS[variant] } : {}),
        summarize: summarizeChannel,
        fields,
      }),
    ),
  ];
  return () => removals.forEach((remove) => remove());
}
