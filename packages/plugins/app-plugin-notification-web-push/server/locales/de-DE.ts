import type { WebPushServerResource } from './en-US.js';

const deDE: WebPushServerResource = {
  testNotification: 'Testbenachrichtigung',
  'issues.unconfigured':
    'Es ist kein privater VAPID-Schlüssel gesetzt, daher wird nichts gepusht. Erzeugen Sie einen unter Laufzeiteinstellungen › Browser-Push oder setzen Sie WEB_PUSH_PRIVATE_KEY, und starten Sie neu.',
  'summary.privateKey': 'Privater VAPID-Schlüssel',
  'summary.contact': 'Kontakt',
  'summary.proxy': 'Proxy',
  'settings.title': 'Browser-Push',
  'settings.privateKeyEffect':
    'Ein dauerhafter P-256-Schlüssel. Wird er geändert, muss jeder Browser Push erneut aktivieren.',
  'settings.contactEffect':
    'Eine mailto:-Adresse oder https://-URL, über die Push-Dienste Sie erreichen.',
  'issues.placeholderContact':
    'Der Push-Kontakt nennt noch example.com. Setzen Sie unter Laufzeiteinstellungen › Browser-Push eine mailto:-Adresse oder https://-URL, die Sie lesen.',
};

export default deDE;
