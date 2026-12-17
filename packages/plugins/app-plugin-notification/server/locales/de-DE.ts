import type { NotificationServerResource } from './en-US.js';

const deDE: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Ungültige Vorlage oder unbekannte Variable.',
    templateChanged: 'Die Vorlage wurde geändert. Bitte neu laden.',
    logNotFound: 'Benachrichtigungsprotokoll nicht gefunden.',
    kindNotFound: 'Benachrichtigungsvorlage nicht gefunden.',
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
      'Der Kanal „{{name}}“ ist deaktiviert oder konnte nicht starten. Prüfen Sie seine Einstellungen und das Serverprotokoll.',
    deliveryChannelUnavailable:
      'Der Kanal dieser Zustellung ist deaktiviert oder konnte nicht starten; sie kann jetzt nicht wiederholt werden.',
    rateLimited:
      'Zu viele Anfragen. Versuchen Sie es in {{retryAfterSeconds}} Sekunden erneut.',
    settingsReadOnly:
      'Die Konfiguration dieser Anwendung kann hier nicht geändert werden.',
    settingInvalid: '„{{field}}“ ist kein gültiger Wert.',
    settingRequired: 'Füllen Sie „{{field}}“ aus.',
    channelNameTaken: 'Es gibt bereits einen Kanal namens „{{name}}“.',
    channelNotDeletable:
      'Der Kanal „{{name}}“ stammt aus config.yml oder dem Anwendungscode und kann nur deaktiviert werden.',
    settingsChanged:
      'Die Einstellungen wurden seit dem Öffnen geändert. Die aktuellen Werte sind geladen; prüfen Sie sie und speichern Sie erneut.',
    settingsStoreDisabled:
      'Das Speichern von Einstellungen ist hier für diese Anwendung ausgeschaltet.',
    settingsSecretsUnavailable:
      'Dieser Wert kann hier nicht gespeichert werden, weil die Anwendung noch keine Geheimnisse speichern kann. Setzen Sie ihn in config.yml oder einer Umgebungsvariable.',
    settingsLocked:
      'Dieser Wert wird durch config.yml oder eine Umgebungsvariable gesetzt und kann hier nicht geändert werden.',
    settingsRejected: 'Die Einstellungen konnten nicht gespeichert werden.',
  },
  audit: {
    updateKindTemplate: 'Text einer Benachrichtigungsvorlage ändern',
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
    configure: 'Konfigurieren',
  },
  channelIssues: {
    unknownType:
      'Kein installiertes Plugin stellt diesen Kanaltyp bereit. Installieren Sie das passende Plugin oder korrigieren Sie den Typ.',
    startFailed:
      'Der Kanal konnte mit seiner Konfiguration nicht starten. Prüfen Sie seine Einstellungen und das Serverprotokoll.',
    restartToStart:
      'Gespeichert. Der Kanal startet, sobald die Anwendung neu startet.',
    restartToApply:
      'Gespeicherte Änderungen werden nach einem Neustart der Anwendung wirksam.',
    restartToRemove:
      'Gelöscht. Der Kanal verschwindet nach einem Neustart der Anwendung.',
  },
  settings: {
    runtime: {
      groups: {
        delivery: 'Zustellung',
        rateLimits: 'Ratenbegrenzungen',
      },
      maxAttempts: 'Versuche pro Zustellung',
      maxAttemptsEffect:
        'Einschließlich des ersten. 1 bedeutet, dass eine fehlgeschlagene Zustellung nicht erneut versucht wird.',
      attemptsUnit: 'Versuche',
      retryInterval: 'Zeit zwischen Versuchen',
      retryIntervalEffect:
        'Wie lange eine fehlgeschlagene Zustellung bis zum nächsten Versuch wartet.',
      secondsUnit: 'Sekunden',
      jobs: 'Job-Warteschlange',
      jobsEffect:
        'Die Hintergrundjob-Konfiguration für Zustellungen. Leer verwendet die Standardkonfiguration.',
      rateLimitsEffect:
        'Wie oft eine Person dies jeweils tun darf; darüber hinaus muss sie warten.',
      rateLimits: {
        channelTest: 'Kanaltests',
        deliveryRetry: 'Erneute Zustellungen',
        kindPreview: 'Vorlagenvorschauen',
        preferencesUpdate: 'Änderungen der Einstellungen',
      },
    },
  },
};

export default deDE;
