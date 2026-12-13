import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  testNotification: 'Test notification',
  'issues.unconfigured':
    'No VAPID private key is set, so nothing is pushed. Set WEB_PUSH_PRIVATE_KEY (push.privateKey) to a persistent key and restart.',
  'issues.keyStore':
    'The secrets store is not ready, so browser subscriptions cannot be saved or read. Set SECRETS_KEYS (secrets.keys) and restart.',
  'summary.privateKey': 'VAPID private key',
  'summary.keyStore': 'Subscription encryption',
  'summary.contact': 'Contact',
  'summary.proxy': 'Proxy',
  'issues.placeholderContact':
    'The push contact still names example.com. Set WEB_PUSH_CONTACT (push.contact) to a mailto: address or https:// URL you monitor.',
};

export type WebPushServerResource = LocaleResource<typeof enUS>;

export default enUS;
