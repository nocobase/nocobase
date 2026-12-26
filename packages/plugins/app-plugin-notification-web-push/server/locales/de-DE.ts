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
  'errors.expired.summary':
    'Das Push-Abonnement dieses Browsers ist abgelaufen',
  'errors.expired.action':
    'Bitten Sie den Empfänger, diese Anwendung in dem Browser zu öffnen und Browserbenachrichtigungen wieder einzuschalten.',
  'errors.deviceOff.summary':
    'Browserbenachrichtigungen sind auf diesem Gerät pausiert oder entfernt',
  'errors.deviceOff.action':
    'Bitten Sie den Empfänger, Browserbenachrichtigungen in seinen Benachrichtigungseinstellungen wieder einzuschalten.',
  'errors.keyChanged.summary':
    'Dieser Browser wurde vor der Änderung des Push-Schlüssels abonniert',
  'errors.keyChanged.action':
    'Bitten Sie den Empfänger, diese Anwendung einmal in dem Browser zu öffnen. Das erneuert das Abonnement.',
  'errors.notConfigured.summary':
    'Für Browser-Push ist kein privater VAPID-Schlüssel festgelegt',
  'errors.notConfigured.action':
    'Erzeugen Sie in den Laufzeiteinstellungen einen privaten VAPID-Schlüssel und bitten Sie die Empfänger, Browserbenachrichtigungen einzuschalten.',
  'errors.authRejected.summary':
    'Der Push-Dienst hat den VAPID-Schlüssel oder den Kontakt abgelehnt',
  'errors.authRejected.action':
    'Prüfen Sie den privaten VAPID-Schlüssel und geben Sie als Kontakt eine mailto:-Adresse oder https://-URL an, die Sie im Blick haben.',
  'errors.rateLimited.summary':
    'Der Push-Dienst hat die Sendehäufigkeit begrenzt',
  'errors.rateLimited.action':
    'Warten Sie, bevor Sie es erneut versuchen, und senden Sie weniger Benachrichtigungen an dasselbe Gerät.',
  'errors.contentInvalid.summary':
    'Der Push-Dienst hat Inhalt oder Link nicht akzeptiert',
  'errors.contentInvalid.action':
    'Kürzen Sie die Benachrichtigung und prüfen Sie, ob ihr Link eine Seite dieser Anwendung öffnet.',
  'errors.unreachable.summary': 'Der Push-Dienst war nicht erreichbar',
  'errors.unreachable.action':
    'Prüfen Sie, ob der Server den Push-Dienst des Browsers über HTTPS erreicht. Ist ein Proxy nötig, legen Sie WEB_PUSH_PROXY_URL fest.',
  'errors.rejected.summary':
    'Der Push-Dienst hat die Benachrichtigung nicht angenommen',
  'errors.rejected.action':
    'Versuchen Sie es später erneut. Schlägt es weiter fehl, bitten Sie den Empfänger, Browserbenachrichtigungen aus- und wieder einzuschalten.',
};

export default deDE;
