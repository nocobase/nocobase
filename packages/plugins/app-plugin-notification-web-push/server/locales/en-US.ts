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
  'errors.expired.summary': "This browser's push subscription has expired",
  'errors.expired.action':
    'Ask the recipient to open this application in that browser and turn browser notifications on again.',
  'errors.deviceOff.summary':
    'Browser notifications are paused or removed on this device',
  'errors.deviceOff.action':
    'Ask the recipient to turn browser notifications on again in their notification settings.',
  'errors.keyChanged.summary':
    'This browser subscribed before the push key was changed',
  'errors.keyChanged.action':
    'Ask the recipient to open this application in that browser once, which renews the subscription.',
  'errors.notConfigured.summary': 'Browser push has no VAPID private key',
  'errors.notConfigured.action':
    'Generate a VAPID private key in the runtime settings, then ask recipients to turn browser notifications on.',
  'errors.authRejected.summary':
    'The push service refused the VAPID key or contact',
  'errors.authRejected.action':
    'Check the VAPID private key, and set the contact to a mailto: address or https:// URL you monitor.',
  'errors.rateLimited.summary':
    'The push service limited the sending frequency',
  'errors.rateLimited.action':
    'Wait before retrying, and send fewer notifications to the same device.',
  'errors.contentInvalid.summary':
    'The push service did not accept the content or link',
  'errors.contentInvalid.action':
    'Shorten the notification and check that its link opens a page of this application.',
  'errors.unreachable.summary': 'The push service could not be reached',
  'errors.unreachable.action':
    "Check that the server can open the browser's push service over HTTPS. Set WEB_PUSH_PROXY_URL if it needs a proxy.",
  'errors.rejected.summary': 'The push service did not accept the notification',
  'errors.rejected.action':
    'Retry later. If it keeps failing, ask the recipient to turn browser notifications off and on again.',
};

export type WebPushServerResource = LocaleResource<typeof enUS>;

export default enUS;
