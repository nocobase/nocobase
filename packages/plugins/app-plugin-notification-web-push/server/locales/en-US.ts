import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  testNotification: 'Test notification',
  'issues.runtimeLink': 'Runtime settings › Browser push',
  'issues.unconfigured':
    'No VAPID private key is set, so nothing is pushed. Generate one under {{link}}, or set WEB_PUSH_PRIVATE_KEY and restart.',
  'summary.privateKey': 'VAPID private key',
  'summary.contact': 'Contact',
  'summary.proxy': 'Proxy',
  'settings.title': 'Browser push',
  'issues.placeholderContact':
    'The push contact still names example.com. Under {{link}}, set a mailto: address or https:// URL you monitor.',
};

export type WebPushServerResource = LocaleResource<typeof enUS>;

export default enUS;
