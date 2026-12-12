import type { NotificationServerResource } from './en-US.js';

const deDE: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Ungültige Vorlage oder unbekannte Variable.',
    templateChanged: 'Die Vorlage wurde geändert. Bitte neu laden.',
    logNotFound: 'Benachrichtigungsprotokoll nicht gefunden.',
    kindNotFound: 'Benachrichtigungsart nicht gefunden.',
    channelNotFound:
      'Es gibt keinen aktivierten Benachrichtigungskanal namens „{{name}}“.',
    channelTestUnsupported:
      'Der Kanal „{{name}}“ kann keine Testnachricht senden.',
    channelNoRecipient:
      'Der Kanal „{{name}}“ hat keine Adresse und kein Gerät von Ihnen.',
    deliveryNotFound: 'Zustellung nicht gefunden.',
    deliveryNotRetryable:
      'Diese Zustellung kann nicht wiederholt werden: Nur eine fehlgeschlagene Zustellung mit unverändertem Kanal kann es.',
    retryReasonRequired: 'Geben Sie einen Grund für die Wiederholung an.',
    preferenceUnknown: 'Diese Benachrichtigung hat diesen Kanal nicht.',
    preferenceRequired:
      'Diese Benachrichtigung wird immer über diesen Kanal gesendet und kann nicht ausgeschaltet werden.',
    channelUnavailable:
      'Der Kanal „{{name}}“ ist deaktiviert oder konnte nicht starten. Prüfen Sie seine Konfiguration in config.yml und das Serverprotokoll.',
    deliveryChannelUnavailable:
      'Der Kanal dieser Zustellung ist deaktiviert oder konnte nicht starten; sie kann jetzt nicht wiederholt werden.',
    rateLimited:
      'Zu viele Anfragen. Versuchen Sie es in {{retryAfterSeconds}} Sekunden erneut.',
  },
  audit: {
    updateKindTemplate: 'Text einer Benachrichtigungsart ändern',
  },
  test: {
    title: 'Testbenachrichtigung',
    body: 'Dies ist ein Test aus Einstellungen › Benachrichtigungen für den Kanal „{{channel}}“.',
  },
  authorization: {
    section: 'Nachrichten',
    title: 'Benachrichtigungen',
    read: 'Anzeigen',
    manage: 'Verwalten',
  },
  channelIssues: {
    unknownType:
      'Kein installiertes Plugin stellt diesen Kanaltyp bereit. Installieren Sie das passende Plugin oder korrigieren Sie den Typ in config.yml.',
    startFailed:
      'Der Kanal konnte mit seiner Konfiguration nicht starten. Prüfen Sie seine Einstellungen in config.yml und das Serverprotokoll.',
  },
};

export default deDE;
