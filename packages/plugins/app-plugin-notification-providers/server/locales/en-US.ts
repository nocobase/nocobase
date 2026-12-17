import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  providers: {
    email: 'Email',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu group bot',
    dingtalkWebhook: 'DingTalk group bot',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Mailer',
    server: 'Server',
    encryption: 'Encryption',
    username: 'Username',
    password: 'Password',
    sender: 'Sender',
    apiKey: 'API key',
    webhook: 'Webhook',
    signingSecret: 'Signing secret',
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
  },
  fields: {
    replyTo: 'Reply-to address',
    mailerEffect:
      'The mailer under Settings › Mail it sends through. Empty uses the default mailer.',
    host: 'SMTP host',
    port: 'Port',
    secure: 'Use TLS',
    secureEffect:
      'Turn on for port 465; leave off for 587, which upgrades with STARTTLS.',
    signingSecretEffect:
      "The robot's signing secret, when signing is turned on for it.",
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'Notification template ID',
    notificationTemplateEffect:
      'An approved template with title and body variables, used for notifications and tests.',
  },
  issues: {
    emailOrigin:
      'Set app.publicOrigin or APP_PUBLIC_ORIGIN to include links to this app in emails.',
    dingtalkSecret:
      "No signing secret is set. A DingTalk robot with signing turned on rejects every message without it: set secret to the robot's signing secret, or protect the robot with keywords or an IP allowlist instead.",
    smsNoPhoneDirectory:
      "No source of user phone numbers: enable the Verification plugin, which keeps users' verified numbers. Until then this channel only sends to numbers a message names, and cannot send a test.",
    smsNoNotificationTemplate:
      'No template is named notification. Add one with title and body variables under templates to send notifications to users and to test this channel.',
  },
};

export type NotificationProvidersResource = LocaleResource<typeof enUS>;
export default enUS;
