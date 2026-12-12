import type { WebPushServerResource } from './en-US.js';

const deDE: WebPushServerResource = {
  testNotification: 'Testbenachrichtigung',
  'issues.unconfigured':
    'Es ist kein privater VAPID-Schlüssel gesetzt, daher wird nichts gepusht. Setzen Sie WEB_PUSH_PRIVATE_KEY (push.privateKey) auf einen dauerhaften Schlüssel und starten Sie neu.',
  'issues.keyStore':
    'Der Secrets-Speicher ist nicht bereit, daher können Browser-Abonnements weder gespeichert noch gelesen werden. Setzen Sie SECRETS_KEYS (secrets.keys) und starten Sie neu.',
  'summary.privateKey': 'Privater VAPID-Schlüssel',
  'summary.keyStore': 'Verschlüsselung der Abonnements',
  'summary.contact': 'Kontakt',
  'summary.proxy': 'Proxy',
  'issues.placeholderContact':
    'Der Push-Kontakt nennt noch example.com. Setzen Sie WEB_PUSH_CONTACT (push.contact) auf eine mailto:-Adresse oder https://-URL, die Sie lesen.',
};

export default deDE;
