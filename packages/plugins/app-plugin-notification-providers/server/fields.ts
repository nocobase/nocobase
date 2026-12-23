import type {
  NotificationI18nText,
  NotificationSettingField,
} from '@nocobase/app-plugin-notification';
import { notificationProviderText } from './i18n.js';

const text = notificationProviderText;

const replyTo: NotificationSettingField = {
  key: 'replyTo',
  label: text('fields.replyTo', 'Reply-to address'),
  input: 'text',
  placeholder: 'support@example.com',
  advanced: true,
};

const from: NotificationSettingField = {
  key: 'from',
  label: text('summary.sender', 'Sender'),
  input: 'text',
  required: true,
  placeholder: 'NocoBase <noreply@example.com>',
};

export const SMTP_CHANNEL_FIELDS: readonly NotificationSettingField[] = [
  {
    key: 'host',
    label: text('fields.host', 'SMTP host'),
    input: 'text',
    required: true,
    placeholder: 'smtp.example.com',
  },
  {
    key: 'port',
    label: text('fields.port', 'Port'),
    input: 'number',
    required: true,
    min: 1,
    max: 65_535,
    placeholder: '587',
  },
  {
    key: 'secure',
    label: text('fields.secure', 'Use TLS'),
    input: 'switch',
    beside: 'port',
  },
  {
    key: 'auth.user',
    label: text('summary.username', 'Username'),
    input: 'text',
  },
  {
    key: 'auth.pass',
    label: text('summary.password', 'Password'),
    input: 'secret',
  },
  from,
  replyTo,
];

export const RESEND_CHANNEL_FIELDS: readonly NotificationSettingField[] = [
  {
    key: 'apiKey',
    label: text('summary.apiKey', 'API key'),
    input: 'secret',
    required: true,
  },
  from,
  replyTo,
];

const smtp = { field: 'provider', equals: 'smtp' } as const;
const resend = { field: 'provider', equals: 'resend' } as const;

/**
 * An Email channel's settings are those of the application mailer it sends through, saved under `mailers` with the
 * channel's name, so password reset and invitations can use the same sender.
 */
export const EMAIL_CHANNEL_FIELDS: readonly NotificationSettingField[] = [
  {
    key: 'provider',
    label: text('fields.provider', 'Sending service'),
    input: 'select',
    required: true,
    options: [
      { value: 'smtp', label: text('providers.smtp', 'SMTP') },
      { value: 'resend', label: text('providers.resend', 'Resend') },
    ],
  },
  ...SMTP_CHANNEL_FIELDS.filter(
    (field) => field !== from && field !== replyTo,
  ).map((field) => ({ ...field, when: smtp })),
  ...RESEND_CHANNEL_FIELDS.filter(
    (field) => field !== from && field !== replyTo,
  ).map((field) => ({ ...field, when: resend })),
  from,
  replyTo,
  {
    key: 'default',
    label: text('fields.defaultMailer', 'Default sender'),
    input: 'switch',
  },
];

/** A group bot's webhook URL carries its token, so it is a secret like the signing secret. */
export function webhookChannelFields(
  placeholder: string,
  /** `null` for a bot that signs nothing. */
  secretLabel: NotificationI18nText | null = text(
    'summary.signingSecret',
    'Signing secret',
  ),
): readonly NotificationSettingField[] {
  return [
    {
      key: 'webhookUrl',
      label: text('summary.webhook', 'Webhook'),
      input: 'secret',
      required: true,
      placeholder,
    },
    ...(secretLabel
      ? [{ key: 'secret', label: secretLabel, input: 'secret' as const }]
      : []),
  ];
}

const aliyun = { field: 'service', equals: 'aliyun' } as const;
const tencent = { field: 'service', equals: 'tencent' } as const;

export const SMS_CHANNEL_FIELDS: readonly NotificationSettingField[] = [
  {
    key: 'service',
    label: text('summary.service', 'Service'),
    input: 'select',
    required: true,
    options: [
      { value: 'aliyun', label: text('fields.aliyun', 'Alibaba Cloud SMS') },
      { value: 'tencent', label: text('fields.tencent', 'Tencent Cloud SMS') },
    ],
  },
  {
    key: 'signName',
    label: text('summary.signName', 'Signature'),
    input: 'text',
    required: true,
  },
  {
    key: 'templates.notification.templateId',
    label: text('fields.notificationTemplate', 'Notification template ID'),
    input: 'text',
    required: true,
  },
  {
    key: 'aliyun.accessKeyId',
    label: text('summary.accessKeyId', 'AccessKey ID'),
    input: 'secret',
    required: true,
    when: aliyun,
  },
  {
    key: 'aliyun.accessKeySecret',
    label: text('summary.accessKeySecret', 'AccessKey secret'),
    input: 'secret',
    required: true,
    when: aliyun,
  },
  {
    key: 'aliyun.endpoint',
    label: text('summary.endpoint', 'Endpoint'),
    input: 'text',
    placeholder: 'dysmsapi.aliyuncs.com',
    advanced: true,
    when: aliyun,
  },
  {
    key: 'aliyun.regionId',
    label: text('summary.region', 'Region'),
    input: 'text',
    placeholder: 'cn-hangzhou',
    advanced: true,
    when: aliyun,
  },
  {
    key: 'tencent.secretId',
    label: text('summary.secretId', 'SecretId'),
    input: 'secret',
    required: true,
    when: tencent,
  },
  {
    key: 'tencent.secretKey',
    label: text('summary.secretKey', 'SecretKey'),
    input: 'secret',
    required: true,
    when: tencent,
  },
  {
    key: 'tencent.sdkAppId',
    label: text('summary.sdkAppId', 'SDK AppID'),
    input: 'text',
    required: true,
    when: tencent,
  },
  {
    key: 'tencent.region',
    label: text('summary.region', 'Region'),
    input: 'text',
    placeholder: 'ap-guangzhou',
    advanced: true,
    when: tencent,
  },
  {
    key: 'tencent.endpoint',
    label: text('summary.endpoint', 'Endpoint'),
    input: 'text',
    placeholder: 'sms.tencentcloudapi.com',
    advanced: true,
    when: tencent,
  },
];
