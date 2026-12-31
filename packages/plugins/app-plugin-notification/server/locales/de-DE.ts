import type { NotificationServerResource } from './en-US.js';

const deDE: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Unbekannte Variable oder ungültige Vorlage.',
    templateChanged:
      'Die Vorlage wurde geändert. Laden Sie sie vor dem Speichern neu.',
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
      'Diese Zustellung kann nicht erneut versucht werden: Das geht nur bei fehlgeschlagenen Zustellungen mit unverändertem Kanal.',
    retryReasonRequired: 'Geben Sie einen Grund für den erneuten Versuch an.',
    preferenceUnknown: 'Diese Benachrichtigung hat diesen Kanal nicht.',
    preferenceRequired:
      'Diese Benachrichtigung wird immer über diesen Kanal gesendet und kann nicht ausgeschaltet werden.',
    channelUnavailable:
      'Der Kanal „{{name}}“ ist deaktiviert oder konnte nicht starten. Prüfen Sie seine Einstellungen und das Serverprotokoll.',
    deliveryChannelUnavailable:
      'Der Kanal dieser Zustellung ist deaktiviert oder konnte nicht starten; sie kann jetzt nicht erneut versucht werden.',
    rateLimited:
      'Zu viele Anfragen. Versuchen Sie es in {{retryAfterSeconds}} Sekunden erneut.',
    settingsReadOnly:
      'Die Konfiguration dieser Anwendung kann hier nicht geändert werden.',
    settingInvalid: '„{{field}}“ ist kein gültiger Wert.',
    settingRequired: 'Füllen Sie „{{field}}“ aus.',
    channelEntryTaken:
      'Es gibt bereits einen Versanddienst namens „{{name}}“. Wählen Sie einen anderen Namen.',
    channelEntryInUse:
      '„{{entry}}“ wird noch von {{users}} verwendet, daher kann der Kanal nicht gelöscht werden. Stellen Sie diese zuerst auf einen anderen Versanddienst um.',
    channelNameTaken: 'Es gibt bereits einen Kanal namens „{{name}}“.',
    channelNotDeletable:
      'Der Kanal „{{name}}“ stammt aus config.yml oder dem Anwendungscode und kann nur deaktiviert werden.',
    smtpConfigLoadFailed:
      'Die aktuelle Konfiguration konnte nicht geladen werden. Der Mailserver kann derzeit nicht geändert werden. Prüfen Sie die Serverprotokolle, korrigieren Sie die Konfiguration und versuchen Sie es erneut.',
    settingsChanged:
      'Die Einstellungen wurden seit dem Öffnen geändert. Die aktuellen Werte sind geladen; prüfen Sie sie und speichern Sie erneut.',
    settingsStoreDisabled:
      'Das Speichern von Einstellungen ist hier für diese Anwendung ausgeschaltet.',
    settingsSecretsUnavailable:
      'Dieser Wert kann hier nicht gespeichert werden, weil die Anwendung noch keine vertraulichen Werte speichern kann. Setzen Sie ihn in config.yml oder einer Umgebungsvariable.',
    settingsLocked:
      'Dieser Wert wird durch config.yml oder eine Umgebungsvariable gesetzt und kann hier nicht geändert werden.',
    settingsRejected: 'Die Einstellungen konnten nicht gespeichert werden.',
  },
  audit: {
    previewTemplate: 'Vorschau einer Benachrichtigungsvorlage anzeigen',
    updateKindTemplate: 'Text einer Benachrichtigungsvorlage ändern',
    resetTemplate:
      'Integrierten Text einer Benachrichtigungsvorlage wiederherstellen',
  },
  test: {
    title: 'Testbenachrichtigung',
    body: 'Dies ist eine Testbenachrichtigung aus Systemeinstellungen › Benachrichtigungen für den Kanal „{{channel}}“.',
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
    usedByChannel: 'Benachrichtigungskanal {{name}}',
    runtime: {
      groups: {
        delivery: 'Zustellung',
        logs: 'Zustellprotokoll',
        rateLimits: 'Ratenbegrenzungen',
      },
      maxAttempts: 'Versuche pro Zustellung',
      attemptsUnit: 'Versuche',
      retryInterval: 'Zeit zwischen Versuchen',
      secondsUnit: 'Sekunden',
      jobs: 'Job-Warteschlange',
      retentionDays: 'Einträge aufbewahren für',
      retentionDaysHint:
        'Ältere abgeschlossene Benachrichtigungen werden automatisch gelöscht. Mit 0 bleiben sie dauerhaft erhalten.',
      daysUnit: 'Tage',
      pruneBatchSize: 'Gelöschte Benachrichtigungen pro Durchgang',
      pruneBatchSizeHint:
        'Verringern Sie den Wert, wenn das Aufräumen die Datenbank verlangsamt.',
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
