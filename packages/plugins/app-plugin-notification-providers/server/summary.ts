import type {
  ChannelConfigSummaryItem,
  NotificationI18nText,
} from '@nocobase/app-plugin-notification';

import { notificationProviderText } from './i18n.js';

/** How a channel summary shows a secret: whether it is set, never any part of it. */
export function maskedSecret(value: unknown): string {
  return typeof value === 'string' && value ? '••••••' : 'not set';
}

/** A webhook address without its path and query, which carry its token. */
export function webhookOrigin(value: unknown): string {
  if (typeof value !== 'string') return 'not set';
  try {
    return `${new URL(value).origin}/…`;
  } catch {
    return 'invalid';
  }
}

/** The labels of the settings this package's channel types summarize, in the reader's language. */
const LABELS = {
  mailer: 'Mailer',
  server: 'Server',
  encryption: 'Encryption',
  username: 'Username',
  password: 'Password',
  sender: 'Sender',
  apiKey: 'API key',
  webhook: 'Webhook',
  signingSecret: 'Signing secret',
  signatureVerificationSecret: 'Signing secret',
  service: 'Service',
  signName: 'Signature',
  templates: 'Templates',
  accessKeyId: 'AccessKey ID',
  accessKeySecret: 'AccessKey secret',
  endpoint: 'Endpoint',
  secretId: 'SecretId',
  secretKey: 'SecretKey',
  sdkAppId: 'SDK AppID',
  region: 'Region',
} as const;

export function summaryLabel(key: keyof typeof LABELS): NotificationI18nText {
  return notificationProviderText(`summary.${key}`, LABELS[key]);
}

/** A credential: only whether it is set. */
export function secretItem(
  key: keyof typeof LABELS,
  value: unknown,
): ChannelConfigSummaryItem {
  const set = typeof value === 'string' && value.length > 0;
  return {
    label: summaryLabel(key),
    value: maskedSecret(value),
    status: set ? 'set' : 'unset',
  };
}

/** A setting shown as configured, or as not set when it has no value. */
export function settingItem(
  key: keyof typeof LABELS,
  value: unknown,
): ChannelConfigSummaryItem {
  return (typeof value === 'string' && value) || typeof value === 'number'
    ? { label: summaryLabel(key), value: String(value) }
    : { label: summaryLabel(key), value: 'not set', status: 'unset' };
}

export const PROVIDERS_CONTRIBUTOR =
  '@nocobase/app-plugin-notification-providers';
