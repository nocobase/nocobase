import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  testNotification: 'Test notification',
  'issues.unconfigured':
    'No VAPID private key is set, so nothing is pushed. Generate one under Runtime settings › Browser push, or set WEB_PUSH_PRIVATE_KEY, and restart.',
  'summary.privateKey': 'VAPID private key',
  'summary.contact': 'Contact',
  'summary.proxy': 'Proxy',
  'settings.title': 'Browser push',
  'settings.privateKeyEffect':
    'A persistent P-256 key. Changing it makes every browser turn push on again.',
  'settings.contactEffect':
    'A mailto: address or https:// URL push services can use to reach you.',
  'issues.placeholderContact':
    'The push contact still names example.com. Under Runtime settings › Browser push, set a mailto: address or https:// URL you monitor.',
};

export type WebPushServerResource = LocaleResource<typeof enUS>;

export default enUS;
