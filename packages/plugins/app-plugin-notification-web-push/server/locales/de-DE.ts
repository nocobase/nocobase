import type { WebPushServerResource } from './en-US.js';

const deDE: WebPushServerResource = {
  testNotification: 'Testbenachrichtigung',
  'issues.unconfigured':
    'Es ist kein privater VAPID-Schlüssel gesetzt, daher wird nichts gepusht. Setzen Sie WEB_PUSH_PRIVATE_KEY (push.privateKey) auf einen dauerhaften Schlüssel und starten Sie neu.',
  'issues.placeholderContact':
    'Der Push-Kontakt nennt noch example.com. Setzen Sie WEB_PUSH_CONTACT (push.contact) auf eine mailto:-Adresse oder https://-URL, die Sie lesen.',
};

export default deDE;
