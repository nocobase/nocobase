import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint:
      'Leeren Sie ein Feld, um wieder den integrierten Text zu nutzen.',
    messageTitle: 'Titel',
    messageBody: 'Text',
    save: 'Speichern',
    invalidTemplate: 'Ungültige Vorlage oder unbekannte Variable.',
    templateChanged: 'Die Vorlage wurde geändert. Bitte neu laden.',
    title: 'Benachrichtigungsvorlagen',
    coverage:
      'Benachrichtigungen, die das System automatisch sendet, und ihr Inhalt. Direkt von Workflows oder eigenem Code gesendete fehlen hier.',
    filters: 'Vorlagen filtern',
    search: 'Vorlagen durchsuchen',
    category: 'Kategorie',
    channel: 'Kanal',
    all: 'Alle',
    details: 'Vorlagendetails',
    close: 'Schließen',
    providedBy: 'Bereitgestellt von {{name}}',
    trigger: 'Wann sie gesendet wird',
    recipients: 'Wer sie erhält',
    businessRule: 'Versandbedingungen',
    languagePolicy: 'Sprache',
    combined:
      'Eine Nachricht enthält alle Sprachen ({{languages}}). Alle Empfänger erhalten denselben Inhalt.',
    singleLocale: 'Wird nur auf {{language}} gesendet.',
    status: 'Versandkanäle',
    statusHelp:
      'Die Kanalrichtlinie legt das Plugin fest; hier nur lesbar. „Eingerichtet“ heißt nur, dass config.yml einen aktiven Kanal hat, nicht, dass die Zustellung gelingt.',
    configured: 'Eingerichtet',
    unconfigured: 'Nicht eingerichtet',
    enabled: 'An',
    disabled: 'Aus',
    variables: 'Variablen',
    variablesHelp:
      'Platzhalter, die beim Senden der Benachrichtigung durch echte Werte ersetzt werden.',
    language: 'Sprache',
    synthetic: 'Nutzt erfundene Beispieldaten und sendet nie.',
    preview: 'Vorschau',
    technical: 'Technische Details',
    templateId: 'Vorlagen-ID',
    package: 'Paket',
    channelTypes: {
      inApp: 'In-App-Nachricht',
      email: 'E-Mail',
    },
    loading: 'Wird geladen…',
    failed: 'Vorlagen konnten nicht geladen werden.',
    forbidden:
      'Sie haben keine Berechtigung, Benachrichtigungsvorlagen anzuzeigen.',
    notFound: 'Diese Vorlage existiert nicht mehr.',
    retry: 'Erneut versuchen',
    empty: 'Es gibt noch keine Benachrichtigungsvorlagen.',
    noResults: 'Keine Vorlage entspricht diesen Filtern.',
    allCategories: 'Alle Kategorien',
    allChannels: 'Alle Kanäle',
    builtIn: 'Integrierter Text',
    customized: 'Eigener Text',
    discard: 'Änderungen verwerfen',
    discardOnClose: 'Beim Schließen gehen Ihre Textänderungen verloren.',
    discardOnChannel:
      'Beim Wechsel des Kanals gehen nicht gespeicherte Änderungen verloren.',
    discardOnLanguage:
      'Beim Wechseln gehen ungespeicherte Änderungen der aktuellen Sprache verloren.',
    discardTitle: 'Ungespeicherte Änderungen verwerfen?',
    editForbidden:
      'Zum Ändern des Textes ist die Verwaltungsberechtigung nötig.',
    insertVariable: 'Variable einfügen:',
    keepEditing: 'Weiter bearbeiten',
    kind: 'Benachrichtigungsart',
    noChannel: 'Kein Kanal',
    notEditable:
      'Der Text dieser Art stammt aus dem Code des Plugins und kann hier nicht geändert werden.',
    reload: 'Neu laden',
    restore: 'Integrierten Text wiederherstellen',
    restoreDescription:
      'Eigener Titel und Text in {{language}} werden entfernt, der integrierte Text gilt wieder.',
    restoreTitle: 'Integrierten Text wiederherstellen?',
    restored: 'Integrierter Text wiederhergestellt.',
    saveFailed: 'Der Text konnte nicht gespeichert werden.',
    saved: 'Text gespeichert.',
    text: 'Text',
    unknownVariables:
      'Unbekannte Variablen {{variables}}. Vor dem Speichern korrigieren.',
    unsaved: 'Ungespeicherte Änderungen',
  },
  logs: {
    deliveryOperations: 'Lieferbetriebe',
    recipeDescription:
      'Verfolgen Sie jede Kanalübergabe und jeden Provider-Versuch.',
    redacted: 'Nachrichtentexte, Empfänger und Lease-Tokens werden geschwärzt.',
    providerAttempts: 'Provider-Versuche',
    eyebrow: 'Benachrichtigungen',
    title: 'Benachrichtigungsprotokolle',
    description:
      'Verfolgen Sie die Zustellung der Benachrichtigung und jeden Provider-Versuch. Nachrichtentexte, Empfänger und Lease-Tokens werden geschwärzt.',
    refreshing: 'Erfrischend…',
    refresh: 'Aktualisieren',
    deliveriesShown: 'Lieferungen angezeigt',
    needAttention: 'Brauche Aufmerksamkeit',
    unavailable: 'Protokolle nicht verfügbar',
    recent: 'Aktuelle Benachrichtigungen',
    loading: 'Lieferhistorie wird geladen…',
    emptyTitle: 'Noch keine Lieferungen',
    emptyDescription:
      'Zustellungsdatensätze werden hier angezeigt, nachdem Benachrichtigungen gesendet wurden.',
    expand: 'Benachrichtigung erweitern',
    collapse: 'Kollapsbenachrichtigung',
    noDeliveries: 'Keine Lieferungen verzeichnet.',
    noAttempts: 'Keine Versuche aufgezeichnet.',
    columns: {
      source: 'Quelle',
      notificationId: 'Benachrichtigungs-ID',
      status: 'Status',
      deliveries: 'Lieferungen',
      created: 'Erstellt',
      channel: 'Kanal',
      provider: 'Anbieter',
      attempts: 'Versuche',
      updated: 'Aktualisiert',
    },
  },
  status: {
    pending: 'ausstehend',
    processing: 'Verarbeitung',
    completed: 'abgeschlossen',
    partial: 'teilweise',
    failed: 'fehlgeschlagen',
    unknown: 'unbekannt',
    preparing: 'Vorbereitung',
    submitting: 'Einreichen',
    retrying: 'erneuter Versuch',
    accepted: 'akzeptiert',
  },
  errors: {
    requestFailed: 'Benachrichtigungsanforderung fehlgeschlagen.',
    inAppRecipientNotFound:
      'Der Empfänger der In-App-Benachrichtigung ist nicht vorhanden.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Benachrichtigungen',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Nachrichten',
    title: 'Benachrichtigungen',
    read: 'Anzeigen',
    manage: 'Verwalten',
  },
  settings: {
    title: 'Benachrichtigungen',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized: 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.',
      network:
        'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} fehlgeschlagen',
    refresh: 'Aktualisieren',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'So fügen Sie einen Kanal hinzu oder ändern ihn',
    promptTitle: 'Prompt für einen Entwicklungsagenten',
    copied: 'Prompt copied.',
    manualCopy:
      'Kopieren fehlgeschlagen. Markieren Sie den Text und kopieren Sie ihn manuell.',
    agentPrompt:
      'Konfigurieren Sie den Benachrichtigungskanal „{{type}}“ in dieser NocoBase-Anwendung. Prüfen Sie zuerst, dass das bereitstellende Plugin registriert ist, und setzen Sie dann {{fields}} über die Anwendungskonfiguration. Ordnen Sie Geheimnisse explizit aus der Bereitstellungsumgebung zu und halten Sie Zugangsdaten aus dem Repository heraus. Nennen Sie anschließend die geänderten Dateien und die nötigen Umgebungsvariablen und erklären Sie Neustart, Test und Empfänger der Testnachricht.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary:
      '{{count}} Zustellungen sind in den letzten 24 Stunden fehlgeschlagen.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Wiederholungen',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Fehlgeschlagene anzeigen',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Wiederholung: keine nach einem Fehler',
      retryValue:
        'Wiederholung: bis zu {{count}} Versuche nach einem Fehler, im Abstand von {{seconds}} s',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Fügen Sie einen Kanal unter notification.channels in config.yml hinzu und starten Sie die Anwendung neu. Aufgeführt sind nur Kanaltypen installierter Plugins; Geheimnisse gehören in Umgebungsvariablen.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent:
      'Test angenommen · Eintrag {{id}}. Die Zahlen der letzten 24 Stunden sind aktualisiert.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· angenommen',
    attention: 'Prüfen',
    builtinBadge: 'Integriert',
    config: {
      audience: 'Empfänger',
      description:
        'Aus notification.channels.{{name}} in config.yml, schreibgeschützt. Änderungen gelten nach einem Neustart.',
      disabled: 'Deaktiviert (enabled: false)',
      enabled: 'Aktiviert',
      howToChange: 'So ändern',
      name: 'Kanalname',
      secretHint:
        'Geheimnisse zeigen nur, ob sie gesetzt sind, nie ihren Inhalt.',
      set: 'Gesetzt',
      settings: 'Einstellungen',
      status: 'Status',
      type: 'Typ',
      unset: 'Nicht gesetzt',
    },
    configured: 'Konfigurierte Kanäle',
    configuredHint:
      'Aus notification.channels in config.yml; Änderungen gelten nach einem Neustart',
    copy: 'Kopieren',
    emptyHint:
      'E-Mail, Gruppen-Bots, SMS und Browser-Push werden unter notification.channels in config.yml hinzugefügt und erscheinen nach einem Neustart hier.',
    emptyTitle: 'Noch keine weiteren Kanäle',
    howToAdd: 'So fügen Sie einen Kanal hinzu',
    noFailures: 'Keine Fehler',
    pendingCount: 'Wartend oder erneut {{count}}',
    showDeliveries: 'Zustellprotokoll anzeigen',
    testDisabled: 'Der Kanal ist in config.yml deaktiviert.',
    testSending: 'Wird gesendet…',
    testToEmail:
      'Sendet nur an die E-Mail-Adresse Ihres Kontos eine Test-E-Mail. Sie erscheint im Zustellprotokoll.',
    testToInbox:
      'Sendet eine Testnachricht in Ihren eigenen App-Posteingang. Sie erscheint im Zustellprotokoll.',
    testToPhone:
      'Sendet nur an Ihre bestätigte Telefonnummer eine Test-SMS. Sie erscheint im Zustellprotokoll.',
    testUnsupported: 'Dieser Kanaltyp kann keinen Test senden.',
    unknownCount: 'Ergebnis unbekannt {{count}}',
    viewConfig: 'Konfiguration von {{channel}} anzeigen',
    yamlCopied: 'Konfigurationsbeispiel kopiert.',
    yamlTitle: 'Beispiel für config.yml',
  },
  kinds: {
    policies: {
      sender: 'Vom Absender gewählt',
      required: 'Immer',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Änderbar',
    notAdjustableShort: 'Nicht änderbar',
    policyHint:
      'Immer: kann nicht abgeschaltet werden. Standardmäßig an/aus: änderbar unter Persönliche Einstellungen › Benachrichtigungen. Die Kanalrichtlinie legt das Plugin fest, das die Art registriert.',
    senderSelects:
      'Der Absender wählt die Kanäle und sendet direkt an konfigurierte Kanäle',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Empfänger, Benachrichtigungs- oder Quell-ID (exakt)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Versuche',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'Alle Kanäle',
    allKinds: 'Alle Benachrichtigungsarten',
    clearFilters: 'Filter zurücksetzen',
    clearSearch: 'Suche löschen',
    copied: 'Kopiert.',
    copy: '{{value}} kopieren',
    deliveryId: 'Zustellungs-ID',
    notificationId: 'Benachrichtigungs-ID',
    emptyHint:
      'Zustellungen erscheinen hier, sobald Benachrichtigungen gesendet werden.',
    emptyTitle: 'Noch keine Zustellungen',
    noResults: 'Keine Zustellungen passen zu diesen Filtern.',
    reasonPlaceholder: 'Zum Beispiel: SMTP-Passwort aktualisiert',
    recipientLabel: 'an',
    retried: 'Die Zustellung wurde erneut übermittelt.',
    total: '{{count}} insgesamt',
  },
  preferences: {
    title: 'Benachrichtigungen',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'So erhalten Sie Benachrichtigungen',
      inApp: 'Ein',
      inAppDetail: 'Glocke in der oberen Leiste und Posteingang',
      noEmail: 'Keine E-Mail-Adresse',
      emailDetail: 'E-Mail-Adresse des Kontos',
    },
    tableTitle: 'Benachrichtigungseinstellungen',
    tableDescription:
      'Jeder Schalter wird einzeln gespeichert, ohne die anderen zu beeinflussen.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Mit „Immer gesendet“ gesperrte Kanäle legt die Richtlinie der Benachrichtigung fest; sie lassen sich nicht ausschalten.',
    notSent: 'Wird über diesen Kanal nicht gesendet',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Hier erscheinen Benachrichtigungen, für die installierte Plugins Ihnen die Wahl der Kanäle lassen. Benachrichtigungen, deren Kanal der Absender wählt, etwa Einladungen, sind nicht aufgeführt.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an, um Ihre Benachrichtigungseinstellungen zu sehen.',
      forbidden:
        'Sie dürfen Ihre Benachrichtigungseinstellungen nicht ansehen.',
      notFound:
        'Diese Anwendung bietet keine persönlichen Benachrichtigungseinstellungen.',
      network:
        'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
      failed:
        'Ihre Benachrichtigungseinstellungen konnten nicht geladen werden. Versuchen Sie es erneut.',
    },
  },
  dataTable: {
    firstPage: 'Erste Seite',
    lastPage: 'Letzte Seite',
    nextPage: 'Nächste Seite',
    previousPage: 'Vorherige Seite',
    pageOf: 'Seite {{page}} von {{pageCount}}',
    rowsPerPage: 'Zeilen pro Seite',
    selectedCount: '{{selected}} von {{total}} Zeile(n) ausgewählt.',
  },
  configForms: {
    section: {
      title: 'Benachrichtigungskanäle',
      description:
        'Die Kanäle, über die Benachrichtigungen versendet werden; der In-App-Posteingang ist eingebaut',
      channels: 'Benachrichtigungskanäle',
    },
    builtIn: {
      title: 'Eingebaute Kanäle',
      description:
        'Immer verfügbar. Sie lassen sich hier weder ändern noch entfernen.',
      protected: 'Eingebaut und geschützt',
      plugin:
        'Von einem Plugin bereitgestellt und in dessen eigenem Abschnitt konfiguriert',
      view: 'Anzeigen',
    },
    variants: {
      email: {
        title: 'E-Mail',
        description: 'Versendet über einen System-Mailabsender',
        hint: 'Wählen Sie einen Absender aus den System-Mailabsendern (mailers). Absender werden dort hinzugefügt und geändert; dieser Kanal verweist nur auf einen.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Ein eigener SMTP-Server',
        hint: 'Für einen Kanal mit eigenem SMTP-Server. Wenn mehrere Funktionen Mails senden, besser ein E-Mail-Kanal mit gemeinsamem Absender.',
      },
      resend: {
        title: 'Resend',
        description: 'Die E-Mail-API von Resend',
        hint: 'Erstellen Sie im Resend-Dashboard einen API-Schlüssel und verifizieren Sie die Domain der Absenderadresse.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS von Alibaba Cloud oder Tencent Cloud',
        hint: 'Wählen Sie den Dienst und tragen Sie dessen Zugangsdaten unter aliyun oder tencent ein. Jede Benachrichtigungsart braucht eine genehmigte Vorlage: Setzen Sie templates.<kind>.templateId und templates.<kind>.params.<name> für ihre Parameter.',
      },
      'feishu-webhook': {
        title: 'Feishu-Webhook',
        description: 'Ein Feishu-Gruppenbot',
        hint: 'Fügen Sie der Feishu-Gruppe einen eigenen Bot hinzu und fügen Sie seine Webhook-URL ein. Bei aktiver Signaturprüfung auch das Signaturgeheimnis setzen.',
      },
      'dingtalk-webhook': {
        title: 'DingTalk-Webhook',
        description: 'Ein DingTalk-Gruppenroboter',
        hint: 'Fügen Sie der DingTalk-Gruppe einen eigenen Roboter hinzu und fügen Sie seine Webhook-URL ein. Wenn der Roboter signiert, auch das Signaturgeheimnis setzen.',
      },
      'wecom-webhook': {
        title: 'WeCom-Webhook',
        description: 'Ein WeCom-Gruppenroboter',
        hint: 'Fügen Sie in WeCom einen Gruppenroboter hinzu und fügen Sie seine Webhook-URL ein, die mit https://qyapi.weixin.qq.com/ beginnt.',
      },
    },
    fields: {
      enabled: {
        title: 'Aktiviert',
        description: 'Benachrichtigungen werden über diesen Kanal versendet.',
      },
      mailer: {
        title: 'Mailabsender',
        description:
          'Der Eintrag der System-Mailabsender, über den dieser Kanal sendet.',
      },
      from: {
        title: 'Von',
        description: 'Etwa NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Antwortadresse',
      },
      host: {
        title: 'SMTP-Host',
      },
      port: {
        title: 'SMTP-Port',
      },
      secure: {
        title: 'Direktes TLS',
        description: 'Verbindet von Anfang an mit TLS, meist über Port 465.',
      },
      authUser: {
        title: 'Benutzername',
      },
      authPass: {
        title: 'Passwort',
        description:
          'Wird verschlüsselt gespeichert. Beim Bearbeiten leer lassen, um das aktuelle zu behalten.',
      },
      apiKey: {
        title: 'API-Schlüssel',
        description:
          'Wird verschlüsselt gespeichert. Beim Bearbeiten leer lassen, um den aktuellen zu behalten.',
      },
      service: {
        title: 'SMS-Dienst',
        description:
          'aliyun oder tencent; die passenden Zugangsdaten eintragen.',
      },
      signName: {
        title: 'Signatur',
        description: 'Die genehmigte SMS-Signatur.',
      },
      templateId: {
        title: 'Vorlagen-ID',
        description: 'Die genehmigte Vorlage für diese Benachrichtigungsart.',
      },
      templateParam: {
        title: 'Vorlagenparameter',
        description:
          'Füllt einen Vorlagenparameter mit einem Wert der Benachrichtigung.',
      },
      aliyunAccessKeyId: {
        title: 'Alibaba Cloud AccessKey-ID',
      },
      aliyunAccessKeySecret: {
        title: 'Alibaba Cloud AccessKey-Secret',
      },
      aliyunEndpoint: {
        title: 'Alibaba Cloud Endpoint',
      },
      aliyunRegionId: {
        title: 'Alibaba Cloud Region',
      },
      tencentSecretId: {
        title: 'Tencent Cloud SecretId',
      },
      tencentSecretKey: {
        title: 'Tencent Cloud SecretKey',
      },
      tencentSdkAppId: {
        title: 'SMS-SdkAppId',
        description: 'Die ID der SMS-Anwendung in der Tencent-Cloud-Konsole.',
      },
      tencentEndpoint: {
        title: 'Tencent Cloud Endpoint',
      },
      tencentRegion: {
        title: 'Tencent Cloud Region',
      },
      webhookUrl: {
        title: 'Webhook-URL',
        description:
          'Wird verschlüsselt gespeichert, da sie das Token des Bots enthält.',
      },
      secret: {
        title: 'Signaturgeheimnis',
        description: 'Nur wenn der Bot Signaturen prüft.',
      },
    },
  },
};

export default deDE;
