import type { WebPushServerResource } from './en-US.js';

const deDE: WebPushServerResource = {
  testNotification: 'Testbenachrichtigung',
  'issues.runtimeLink': 'Laufzeiteinstellungen › Browser-Push',
  'issues.unconfigured':
    'Es ist kein privater VAPID-Schlüssel gesetzt, daher wird nichts gepusht. Erzeugen Sie einen unter {{link}} oder setzen Sie WEB_PUSH_PRIVATE_KEY und starten Sie neu.',
  'summary.privateKey': 'Privater VAPID-Schlüssel',
  'summary.contact': 'Kontakt',
  'summary.proxy': 'Proxy',
  'settings.title': 'Browser-Push',
  'issues.placeholderContact':
    'Der Push-Kontakt nennt noch example.com. Setzen Sie unter {{link}} eine mailto:-Adresse oder https://-URL, die Sie regelmäßig prüfen.',
};

export default deDE;
