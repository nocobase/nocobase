import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Registriert: {{total}} · Aktiviert: {{active}}',
  'push.active': 'Aktiv',
  'push.paused': 'Pausiert',
  'push.pause': 'Pausieren',
  'push.resume': 'Fortsetzen',
  'push.title': 'Geräte für Push-Benachrichtigungen',
  'push.name': 'Gerätename',
  'push.empty': 'Keine registrierten Geräte',
  'push.unavailable':
    'Push ist nicht eingerichtet. Bitten Sie die Administration, VAPID und den Schlüssel zum Verschlüsseln vertraulicher Werte einzurichten.',
  'push.current': 'Dieses Gerät',
  'push.more': 'Geräteaktionen',
  'push.remove': 'Entfernen',
  'push.removeTitle': 'Gerät „{{name}}“ entfernen?',
  'push.removeHint':
    'Dieses Gerät empfängt keine Push-Benachrichtigungen mehr. Sie können Push auf diesem Gerät wieder einschalten.',
  'push.cancel': 'Abbrechen',
  'push.saved': 'Geräteeinstellungen gespeichert',
  'push.saving': 'Geräteeinstellungen werden gespeichert',
  'push.testSent': 'Der Push-Dienst hat die Testbenachrichtigung angenommen',
  'push.invalid':
    'Der Browser hat ungültige Abonnementdaten geliefert. Versuchen Sie es erneut.',
  'push.endpoint':
    'Der Server unterstützt den Push-Dienst dieses Browsers nicht.',
  'push.owned':
    'Das Browser-Abonnement gehört zu einem anderen Konto. Entfernen Sie es dort und abonnieren Sie erneut.',
  'push.browserFailed':
    'Der Browser konnte kein Push-Abonnement erstellen. Prüfen Sie die Benachrichtigungseinstellungen und die Verbindung.',
  'push.expired':
    'Das Geräteabonnement ist abgelaufen oder wurde entfernt. Abonnieren Sie auf dem Gerät erneut.',
  'push.testPaused':
    'Aktivieren Sie Push auf diesem Gerät wieder, bevor Sie eine Testbenachrichtigung senden.',
  'push.testLimited': 'Warten Sie 30 Sekunden zwischen Testbenachrichtigungen.',
  'push.testNetwork':
    'Der Server konnte den Push-Dienst nicht erreichen. Bitten Sie die Administration, Netzwerk und Web-Push-Proxy zu prüfen.',
  'push.testGatewayAuth':
    'Der Push-Dienst hat die Zugangsdaten des Servers abgelehnt. Lassen Sie den VAPID-Schlüssel prüfen.',
  'push.testGatewayLimited':
    'Der Push-Dienst begrenzt die Anfragen. Versuchen Sie es später erneut.',
  'push.testGateway':
    'Der Push-Dienst konnte die Testbenachrichtigung nicht annehmen. Versuchen Sie es später erneut.',
  'push.deviceLimit':
    'Sie haben die maximale Anzahl an Geräten erreicht. Entfernen Sie ein Gerät, das Sie nicht mehr verwenden, und versuchen Sie es erneut.',
  'push.failed':
    'Push-Benachrichtigungen konnten nicht aktualisiert werden. Versuchen Sie es erneut.',
  'push.loadingFailed':
    'Geräte konnten nicht geladen werden. Versuchen Sie es erneut.',
  'push.retry': 'Erneut versuchen',
  'push.description':
    'Schalten Sie Push auf jedem Gerät, das Benachrichtigungen erhalten soll, einzeln ein. Danach kommen Benachrichtigungen auch bei geschlossener App an.',
  'push.subscribe': 'Push auf diesem Gerät einschalten',
  'push.test': 'Test senden',
  'push.emptyHint':
    'Schalten Sie dieses Gerät oben ein oder öffnen Sie diese Seite auf einem anderen Gerät.',
  'push.nameHint': 'Ohne Namen werden Browser und System als Name verwendet.',
  'push.subscribed': 'Push ist auf diesem Gerät eingeschaltet',
  'push.removed': 'Gerät entfernt',
  'push.subscribedAt': 'Abonniert am {{date}}',
  'push.emptyBlocked':
    'Sobald Benachrichtigungen erlaubt sind, können Sie Push für dieses Gerät einschalten.',
  'push.recheck': 'Erneut prüfen',
  'push.blocked.unconfigured.title': 'Push ist nicht eingerichtet',
  'push.blocked.unconfigured.hint':
    'Bitten Sie einen Administrator, den Browser-Push-Kanal (VAPID und den Schlüssel zum Verschlüsseln vertraulicher Werte) in config.yml einzurichten.',
  'push.blocked.unsupported.title':
    'Dieser Browser kann keine Push-Nachrichten empfangen',
  'push.blocked.unsupported.hint':
    'Push benötigt HTTPS und einen Browser mit Web-Push-Unterstützung. Öffnen Sie diese Seite über HTTPS in einem aktuellen Browser.',
  'push.blocked.ios.title':
    'Fügen Sie die App zuerst zum Home-Bildschirm hinzu',
  'push.blocked.ios.hint':
    'Auf iPhone oder iPad (iOS 16.4 oder neuer) wählen Sie im Teilen-Menü von Safari „Zum Home-Bildschirm“, öffnen die App über ihr Symbol und schalten Push dort ein.',
  'push.blocked.denied.title': 'Dieser Browser blockiert Benachrichtigungen',
  'push.blocked.denied.hint':
    'Erlauben Sie Benachrichtigungen in den Website-Einstellungen Ihres Browsers und laden Sie die Seite neu. Auf iPhone oder iPad fügen Sie die App zuerst zum Home-Bildschirm hinzu und öffnen sie von dort.',
  'push.status.unavailable': 'Nicht verfügbar',
  'push.status.unavailableDetail':
    'Push wurde vom Administrator nicht eingerichtet',
  'push.status.denied': 'Dieser Browser blockiert Benachrichtigungen',
  'push.status.unsupported': 'Dieser Browser unterstützt kein Push',
  'push.status.otherDevices':
    'Andere Geräte mit aktiviertem Push sind nicht betroffen',
  'push.status.active': 'Eingeschaltete Geräte: {{n}}',
  'push.status.none': 'Noch kein Gerät eingeschaltet',
  'push.status.thisDevice': 'Einschließlich dieses Geräts',
  'push.status.notThisDevice': 'Auf diesem Gerät ausgeschaltet',
  'push.status.notOnThisBrowser': 'In diesem Browser nicht verfügbar',
  'channelType.title': 'Browser-Push',
  'channelType.testHint':
    'Sendet eine Testbenachrichtigung an die Browser, für die Sie Push aktiviert haben. Aktivieren Sie es zuerst unter Persönliche Einstellungen › Benachrichtigungen.',
};

export default deDE;
