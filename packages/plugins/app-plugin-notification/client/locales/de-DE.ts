import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  templates: {
    add: 'Benachrichtigungsvorlage hinzufügen',
    addTitle: 'Benachrichtigungsvorlage hinzufügen',
    addHint:
      'Benachrichtigungsvorlagen werden im Code hinzugefügt, von dem Plugin, dem das Geschäftsereignis gehört. Geben Sie diesen Prompt einem Entwicklungsagenten, um eine hinzuzufügen.',
    agentPrompt:
      'Füge dieser NocoBase-Anwendung eine Benachrichtigungsvorlage hinzu. Lies zuerst den Skill {{skill}}, besonders {{reference}}.\n\nLöse im serverseitigen Service-Provider des Plugins, dem das Geschäftsereignis gehört, in {{boot}} {{service}} aus {{module}} auf und rufe {{register}} auf mit: einer stabilen id wie {{id}}; contributor (dem Paketnamen) und contributorLabel; category, name, trigger, recipients und businessRule; languagePolicy; variables mit Beschreibungen; Kanalrichtlinien wie {{policies}}; {{defaults}} mit Titel und Text für jede Sprache; und einem synthetischen sample. Bewahre den Freigabe-Callback auf, den {{register}} zurückgibt, und rufe ihn in {{shutdown}} auf.\n\nSchreibe jeden Text für Administratoren als {{text}} mit dem englischen Text als defaultValue und füge die Schlüssel den Client-Sprachdateien des Plugins für jede Sprache hinzu, die es mitbringt.\n\nSende sie aus dem Geschäftscode über {{service}}: {{send}}; leite idempotencyKey aus dem Geschäftsereignis ab, damit ein wiederholtes Ereignis nur einmal sendet. Deklariere für einmalige Links oder Codes {{directOnly}} und sende sie stattdessen mit {{sendDirect}}, damit sie nie im Zustellprotokoll erscheinen.\n\nFüge neben den vorhandenen Servertests des Plugins einen Test hinzu, der die Vorlage registriert und damit benachrichtigt, führe lint, typecheck und test des Plugins aus und nenne dann die geänderten Dateien und wo die Vorlage erscheint: Systemeinstellungen › Benachrichtigungen › Benachrichtigungsvorlagen.',
    messageTitle: 'Titel',
    messageBody: 'Text',
    save: 'Speichern',
    invalidTemplate: 'Unbekannte Variable oder ungültige Vorlage.',
    directOnly: 'Nur Direktversand',
    directOnlyHint:
      'Wird nur synchron direkt gesendet und nie im Zustellprotokoll erfasst.',
    conflictTitle: 'Jemand anderes hat diesen Text geändert',
    conflictHint:
      'Es wurde nichts gespeichert. Kopieren Sie Änderungen, die Sie behalten möchten, und laden Sie dann den neuesten Text.',
    loadLatest: 'Meine Änderungen verwerfen und neuesten Text laden',
    title: 'Benachrichtigungsvorlagen',
    filters: 'Vorlagen filtern',
    search: 'Benachrichtigungsvorlagen suchen',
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
    templateId: 'ID der Benachrichtigungsvorlage',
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
    empty: 'Es gibt noch keine Benachrichtigungsvorlagen',
    noResults: 'Keine Vorlage entspricht diesen Filtern',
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
    insertVariable: 'Variable einfügen',
    keepEditing: 'Weiter bearbeiten',
    kind: 'Benachrichtigungsvorlage',
    noChannel:
      'Kein Kanal eingerichtet. Fügen Sie im Tab „Kanäle“ einen hinzu oder aktivieren Sie einen.',
    notEditable:
      'Der Text dieser Vorlage stammt aus dem Code ihres Plugins und kann hier nicht geändert werden.',
    restore: 'Integrierten Text wiederherstellen',
    restoreDescription:
      'Eigener Titel und Text auf {{language}} werden entfernt, der integrierte Text gilt wieder.',
    restoreTitle: 'Integrierten Text wiederherstellen?',
    restored: 'Integrierter Text wiederhergestellt',
    saveFailed: 'Der Text konnte nicht gespeichert werden.',
    saved: 'Text gespeichert',
    text: 'Text',
    unknownVariables:
      'Unbekannte Variablen {{variables}}. Vor dem Speichern korrigieren.',
    fillDefault: 'Standardtext einfügen',
    fillShared: 'Gemeinsamen Text einfügen',
    blankText:
      'Geben Sie einen Text ein oder leeren Sie das Feld, um den Standardtext zu verwenden.',
    unmatchedBraces:
      'Klammern ohne Gegenstück: {{braces}}. Schreiben Sie Variablen als {{example}}.',
    searchVariables: 'Variablen suchen',
    noMatchingVariables: 'Keine passenden Variablen',
    lastChangedBy: 'Zuletzt geändert von {{name}}, {{time}}',
    lastChanged: 'Zuletzt geändert: {{time}}',
    unsaved: 'Ungespeicherte Änderungen',
    emptyHint:
      'Vorlagen erscheinen hier, sobald ein Plugin sie im Code registriert.',
    statusFilter: 'Vorlagenstatus',
    allTemplates: 'Alle Vorlagen',
    customizedOnly: 'Nur angepasst',
    channelOverridesOnly: 'Mit Kanal-Vorlagen',
    templateMode: 'Vorlage',
    sharedDefaultAll: 'Für alle Kanäle gemeinsam',
    sharedDefaultLabel: 'Gemeinsamer Standard',
    modifiedBadge: 'Geändert',
    sharedDefaultTab: 'Gemeinsam (Standard)',
    addChannelOverride: 'Kanal-Vorlage hinzufügen',
    removeChannelOverride: 'Kanal-Vorlage entfernen',
    removeChannelTitle: 'Kanal-Vorlage entfernen?',
    removeChannelDescription:
      'Die angepasste Vorlage für {{channel}} in {{language}} wird entfernt und folgt wieder dem gemeinsamen Standard.',
    channelOverrideRemoved: 'Kanal-Vorlage entfernt.',
    channelOverrideHint:
      'Überschreibt nur {{channel}}. Nach dem Entfernen gilt wieder der gemeinsame Standard.',
    policySummary:
      'Standardrichtlinie und Kanäle (Änderungen gelten für alle erbenden Vorlagen)',
    showDetails: 'Erweitern',
    hideDetails: 'Einklappen',
    emailAutoLinkHint:
      'E-Mails hängen den Link automatisch an, wenn keine Link-Variable im Text steht.',
  },
  logs: {
    deliveryOperations: 'Zustellungen',
    recipeDescription:
      'Verfolgen Sie jede Übergabe an einen Kanal und jeden Versuch beim Anbieter.',
    redacted:
      'Nachrichtentexte, Empfänger und interne Sperr-Token werden unkenntlich gemacht.',
    providerAttempts: 'Versuche beim Anbieter',
    eyebrow: 'Benachrichtigungen',
    title: 'Benachrichtigungsprotokoll',
    description:
      'Verfolgen Sie die Zustellung von Benachrichtigungen und jeden Versuch beim Anbieter. Nachrichtentexte, Empfänger und interne Sperr-Token werden unkenntlich gemacht.',
    refreshing: 'Wird aktualisiert…',
    refresh: 'Aktualisieren',
    deliveriesShown: 'Angezeigte Zustellungen',
    needAttention: 'Zu prüfen',
    unavailable: 'Protokoll nicht verfügbar',
    recent: 'Neueste Benachrichtigungen',
    loading: 'Zustellprotokoll wird geladen…',
    emptyTitle: 'Noch keine Zustellungen',
    emptyDescription:
      'Zustellungen erscheinen hier, sobald Benachrichtigungen gesendet wurden.',
    expand: 'Benachrichtigung ausklappen',
    collapse: 'Benachrichtigung einklappen',
    noDeliveries: 'Keine Zustellungen aufgezeichnet',
    noAttempts: 'Keine Versuche aufgezeichnet',
    columns: {
      source: 'Quelle',
      notificationId: 'Benachrichtigungs-ID',
      status: 'Status',
      deliveries: 'Zustellungen',
      created: 'Erstellt',
      channel: 'Kanal',
      provider: 'Anbieter',
      attempts: 'Versuche',
      updated: 'Aktualisiert',
    },
  },
  status: {
    pending: 'ausstehend',
    processing: 'wird verarbeitet',
    completed: 'abgeschlossen',
    partial: 'teilweise',
    failed: 'fehlgeschlagen',
    unknown: 'unbekannt',
    preparing: 'wird vorbereitet',
    submitting: 'wird übermittelt',
    retrying: 'erneuter Versuch',
    accepted: 'angenommen',
  },
  errors: {
    requestFailed: 'Die Benachrichtigungsanfrage ist fehlgeschlagen.',
    inAppRecipientNotFound:
      'Der Empfänger der In-App-Nachricht existiert nicht.',
  },
  common: {
    close: 'Schließen',
    done: 'Fertig',
    cancel: 'Abbrechen',
  },
  nav: {
    notifications: 'Benachrichtigungen',
    notificationsDescription:
      'Kanäle, Benachrichtigungsvorlagen, Laufzeiteinstellungen und das Zustellprotokoll.',
    preferencesDescription:
      'Wählen Sie, wie Sie die einzelnen Benachrichtigungen erhalten.',
  },
  authorization: {
    section: 'Nachrichten',
    title: 'Benachrichtigungen',
    read: 'Anzeigen',
    manage: 'Verwalten',
    configure: 'Konfigurieren',
  },
  settings: {
    title: 'Benachrichtigungen',
    tabs: {
      channels: 'Kanäle',
      kinds: 'Benachrichtigungsvorlagen',
      deliveries: 'Zustellprotokoll',
      runtime: 'Laufzeiteinstellungen',
    },
    loading: 'Wird geladen…',
    retryLoad: 'Erneut versuchen',
    errors: {
      unauthorized: 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.',
      network:
        'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
      forbidden:
        'Sie haben keine Berechtigung, die Benachrichtigungseinstellungen anzuzeigen.',
      notFound: 'Dieser Eintrag existiert nicht mehr.',
      failed:
        'Laden fehlgeschlagen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    },
    refresh: 'Aktualisieren',
    form: {
      discardTitle: 'Ungespeicherte Änderungen verwerfen?',
      discardDescription:
        'Ihre Änderungen sind nicht gespeichert. Wenn Sie fortfahren, gehen sie verloren.',
      keepEditing: 'Weiter bearbeiten',
      discard: 'Änderungen verwerfen',
      save: 'Speichern',
      unsaved: 'Ungespeicherte Änderungen',
      choose: 'Auswählen…',
      useDefault: 'Standard',
      keepSecret: 'Unverändert',
      notSet: 'Nicht gesetzt',
      generate: 'Erzeugen',
      advanced: 'Erweitert',
      setByEnvironment: 'Durch die Umgebungsvariable {{name}} gesetzt',
      source: {
        config: 'In config.yml gesetzt',
        store: 'Auf dieser Seite gespeichert',
        default: 'Standardwert',
        code: 'Durch den Code der Anwendung gesetzt',
      },
      channelSource: {
        environment:
          'Sein Versanddienst wird durch Umgebungsvariablen festgelegt.',
        config: 'Dieser Kanal ist in config.yml definiert.',
        store: 'Dieser Kanal wurde auf dieser Seite hinzugefügt.',
        code: 'Dieser Kanal ist im Code der Anwendung definiert.',
      },
      errors: {
        required: 'Pflichtfeld.',
        range: 'Geben Sie einen Wert von {{min}} bis {{max}} ein.',
        whole: 'Geben Sie eine ganze Zahl ein.',
        rateLimit:
          'Geben Sie mindestens 1 Anfrage und ein Zeitfenster von 1 bis 86400 Sekunden als ganze Zahlen ein.',
        name: 'Beginnen Sie mit einem Buchstaben und verwenden Sie nur Buchstaben, Ziffern, - oder _; kein anderer Kanal darf so heißen.',
        invalid: 'Prüfen Sie diesen Wert.',
        userNeedsPassword: 'Geben Sie zum Benutzernamen auch das Passwort ein.',
        passwordNeedsUser: 'Geben Sie zum Passwort auch den Benutzernamen ein.',
      },
    },
    change: {
      restart: 'Wird nach einem Neustart der Anwendung wirksam.',
      shadowed:
        'Noch nicht wirksam: Die Umgebungsvariable {{name}} bestimmt weiterhin den Wert.',
      overridden:
        'Noch nicht wirksam: Die Bereitstellung bestimmt weiterhin den Wert.',
    },
    runtime: {
      requests: 'Anfragen',
      requestsPer_one: 'Mal pro',
      requestsPer_other: 'Mal pro',
      window: 'Zeitfenster',
      seconds_one: 'Sekunde',
      days_one: 'Tag',
      seconds_other: 'Sekunden',
      days_other: 'Tage',
      saved: 'Laufzeiteinstellungen gespeichert',
      saveFailed: 'Die Einstellungen konnten nicht gespeichert werden.',
      readonly: {
        unavailable:
          'Die Konfiguration dieser Anwendung kann hier nicht geändert werden.',
        storeDisabled:
          'Das Speichern von Einstellungen ist hier für diese Anwendung ausgeschaltet. Ändern Sie sie in config.yml und starten Sie neu.',
        permission:
          'Sie können diese Einstellungen ansehen, aber nicht ändern.',
      },
      generated:
        'Ein neuer Schlüssel ist eingetragen. Nach dem Speichern muss jeder Browser Push erneut aktivieren.',
      locked: 'Durch die Bereitstellung gesperrt.',
      attempts_one: 'Versuch',
      attempts_other: 'Versuche',
    },
  },
  channels: {
    guideTitle: 'So fügen Sie einen Kanal hinzu oder ändern ihn',
    promptTitle: 'Prompt für einen Entwicklungsagenten',
    copied: 'Prompt kopiert',
    manualCopy:
      'Kopieren fehlgeschlagen. Markieren Sie den Text und kopieren Sie ihn manuell.',
    agentPrompt:
      'Konfiguriere den Benachrichtigungskanal „{{type}}“ in dieser NocoBase-Anwendung. Prüfe zuerst, ob das Plugin, das ihn bereitstellt, registriert ist, und setze dann {{fields}} über die Anwendungskonfiguration. Ordne vertrauliche Werte ausdrücklich aus der Bereitstellungsumgebung zu und halte Zugangsdaten aus dem Repository heraus. Nenne anschließend die geänderten Dateien und die Umgebungsvariablen, die die Bereitstellung benötigt, und erkläre, wie man neu startet, wie man testet und wer die Testnachricht erhält.',
    retryPrompt:
      'Prüfe notification.retry in config.yml. Setze maxAttempts (einschließlich des ersten Versuchs) und intervalMs auf die gewünschten Werte. Erkläre, wie viele Wiederholungen sich daraus ergeben und wie die Konfiguration angewendet wird.',
    failureSummary_one:
      '{{count}} Zustellung ist in den letzten 24 Stunden fehlgeschlagen.',
    failureSummary_other:
      '{{count}} Zustellungen sind in den letzten 24 Stunden fehlgeschlagen.',
    guideTypes: {
      email: 'E-Mail',
      'feishu-webhook': 'Feishu-Gruppenbot',
      'dingtalk-webhook': 'DingTalk-Gruppenbot',
      'wecom-webhook': 'WeCom-Gruppenbot',
      'web-push': 'Browser-Push',
      sms: 'SMS',
      retry: 'Wiederholungen',
    },
    title: 'Kanäle',
    failing:
      'Fehlgeschlagene Zustellungen über {{channel}} in den letzten 24 Stunden: {{count}}.',
    showFailures: 'Fehlgeschlagene anzeigen',
    empty:
      'Es sind keine Kanäle konfiguriert. Fügen Sie einen unter notification.channels in config.yml hinzu.',
    columns: {
      name: 'Name',
      type: 'Typ',
      contributor: 'Bereitgestellt von',
      last24h: 'Zustellungen der letzten 24 Stunden',
      status: 'Status',
      actions: 'Aktionen',
    },
    failedCount: '{{count}} fehlgeschlagen',
    acceptedCount: '{{count}} angenommen',
    test: 'Testen',
    howTo: 'Anleitung zur Kanalkonfiguration',
    howToHint:
      'Fügen Sie einen Kanal unter notification.channels in config.yml hinzu und starten Sie die Anwendung neu. Aufgeführt sind nur Kanaltypen installierter Plugins; vertrauliche Werte gehören in Umgebungsvariablen.',
    testTitle: '{{channel}} testen',
    testToYou:
      'Sendet eine Testbenachrichtigung nur an Sie, an Ihr eigenes Konto oder Ihre Geräte. Sie erscheint im Zustellprotokoll.',
    testToGroup:
      'Sendet eine Testnachricht an die Gruppe oder Adresse, für die dieser Kanal eingerichtet ist. Sie erscheint im Zustellprotokoll.',
    testSend: 'Test senden',
    testSent:
      'Test angenommen, Eintrag {{id}}. Die Zahlen der letzten 24 Stunden sind aktualisiert.',
    testFailed: 'Der Test konnte nicht gesendet werden.',
    attention: 'Prüfen',
    builtinBadge: 'Integriert',
    config: {
      enabled: 'Aktiviert',
      howToChange: 'So ändern',
      name: 'Kanalname',
      set: 'Gesetzt',
      type: 'Typ',
      unset: 'Nicht gesetzt',
    },
    copy: 'Kopieren',
    emptyHint:
      'E-Mail-, Gruppenbot-, SMS- und Browser-Push-Kanäle erscheinen hier, sobald sie hinzugefügt sind.',
    emptyTitle: 'Noch keine Kanäle',
    pendingCount: 'Ausstehend oder in Wiederholung: {{count}}',
    showDelivery: 'Zustellungsdetails anzeigen',
    testPending:
      'Der Test wird noch gesendet. Das Ergebnis steht in den Zustellungsdetails.',
    testRetrying:
      'Der erste Versuch ist fehlgeschlagen. Es wird automatisch erneut gesendet.',
    showDeliveries: 'Zustellprotokoll anzeigen',
    testDisabled: 'Der Kanal ist deaktiviert.',
    testSending: 'Wird gesendet…',
    testToEmail:
      'Sendet eine Test-E-Mail nur an die E-Mail-Adresse Ihres Kontos. Sie erscheint im Zustellprotokoll.',
    testToInbox:
      'Sendet eine Testnachricht an Ihren eigenen Posteingang in der Anwendung. Sie erscheint im Zustellprotokoll.',
    testToPhone:
      'Sendet eine Test-SMS nur an Ihre bestätigte Telefonnummer. Sie erscheint im Zustellprotokoll.',
    testUnsupported: 'Dieser Kanaltyp kann keinen Test senden.',
    yamlCopied: 'Konfigurationsbeispiel kopiert',
    yamlTitle: 'Beispiel für config.yml',
    add: 'Kanal hinzufügen',
    filters: 'Kanäle filtern',
    search: 'Kanäle suchen',
    allTypes: 'Alle Typen',
    allStatuses: 'Alle Status',
    health: {
      normal: 'Normal',
      attention: 'Prüfen',
      disabled: 'Deaktiviert',
    },
    total: 'Insgesamt {{count}}',
    noMatches: 'Keine Kanäle entsprechen diesen Filtern',
    actionsFor: 'Aktionen für {{name}}',
    edit: 'Bearbeiten',
    view: 'Ansehen',
    delete: 'Löschen',
    deleted: '{{name}} gelöscht',
    deleteFailed: 'Der Kanal konnte nicht gelöscht werden.',
    deleteTitle: '{{name}} löschen?',
    restore: 'Werte aus config.yml wiederherstellen',
    restoreTitle: '{{name}} auf die Werte aus config.yml zurücksetzen?',
    restoreDescription:
      'Was auf dieser Seite gespeichert wurde, wird entfernt, und die Werte aus config.yml gelten sofort.',
    restored: '{{name}} auf die Werte aus config.yml zurückgesetzt',
    restoreFailed: 'Die Werte konnten nicht wiederhergestellt werden.',
    deleteBlocked:
      '„{{entry}}“ wird noch von {{users}} verwendet. Stellen Sie diese auf einen anderen Versanddienst um, bevor Sie den Kanal löschen.',
    deleteDescription:
      'Darüber werden sofort keine Benachrichtigungen mehr gesendet. Das Zustellprotokoll bleibt erhalten.',
    form: {
      usedBy: 'Auch verwendet von: {{users}}',
      addTitle: 'Kanal hinzufügen',
      editTitle: 'Kanal bearbeiten',
      viewTitle: 'Kanaldetails',
      saved: '{{name}} gespeichert',
      saveFailed: 'Der Kanal konnte nicht gespeichert werden.',
      readonly: {
        builtin: 'Der integrierte Posteingang braucht keine Einrichtung.',
        config:
          'Dieser Kanal ist in config.yml definiert und wird dort geändert.',
        code: 'Dieser Kanal wird vom Anwendungscode definiert.',
        permission: 'Sie können diesen Kanal ansehen, aber nicht ändern.',
        storeDisabled:
          'Das Speichern von Einstellungen ist hier für diese Anwendung ausgeschaltet. Ändern Sie diesen Kanal in config.yml und starten Sie neu.',
        locked:
          'Die Bereitstellung sperrt diesen Kanal, daher kann er hier nicht geändert werden.',
      },
    },
  },
  kinds: {
    policies: {
      sender: 'Vom Absender gewählt',
      required: 'Immer',
      on: 'Standardmäßig an',
      off: 'Standardmäßig aus',
    },
    adjustable: 'Von jedem selbst änderbar: {{channels}}',
    notAdjustable: 'Nicht selbst änderbar',
    sentDirectly: 'Direkt an konfigurierte Kanäle gesendet',
    sentLast7Days: '{{count}} in 7 Tagen gesendet',
    policyTitle: 'Kanalrichtlinie',
    personCanChange: 'von jedem selbst änderbar',
    adjustableShort: 'Änderbar',
    notAdjustableShort: 'Nicht änderbar',
    senderSelects:
      'Der Absender wählt die Kanäle und sendet direkt an konfigurierte Kanäle',
  },
  channelTypes: {
    'in-app': 'In-App-Nachrichten',
    email: 'E-Mail',
    'web-push': 'Browser-Push',
    sms: 'SMS',
    im: 'Gruppenchat',
  },
  deliveries: {
    filters: 'Zustellungen filtern',
    outcome: 'Ergebnis',
    all: 'Alle',
    outcomes: {
      failed: 'Fehlgeschlagen',
      retrying: 'Wird erneut versucht',
      unknown: 'Ergebnis unbekannt',
      pending: 'Ausstehend',
      accepted: 'Angenommen',
      skipped: 'Übersprungen',
    },
    skipped: {
      search: 'Benachrichtigungs-ID, Quellname oder -ID (exakt)',
      reasonsColumn: 'Gründe für das Überspringen',
      back: 'Zurück zu den Zustellungsdetails',
      deliveriesColumn: 'Zustellungen',
      view: 'Übersprungene Empfänger anzeigen',
      title: 'Übersprungene Empfänger',
      hint: 'Personen, an die diese Benachrichtigung nicht gesendet wurde, und der Grund.',
      empty: 'Bei dieser Benachrichtigung wurde niemand übersprungen.',
      limited: 'Die ersten {{shown}} von {{total}} werden angezeigt.',
      emptyTitle: 'Keine übersprungenen Benachrichtigungen',
      noResults:
        'Keine übersprungenen Benachrichtigungen entsprechen diesen Filtern',
      nobody:
        'Niemand hat diese Benachrichtigung erhalten: Alle Empfänger wurden übersprungen.',
      reasons: {
        preference: 'Vom Empfänger ausgeschaltet',
        no_channel: 'Kein Kanal verfügbar',
        no_recipient: 'Keine Adresse im Kanal',
      },
      reasonHints: {
        preference:
          'Die Person hat diesen Kanal in ihren Benachrichtigungseinstellungen ausgeschaltet.',
        no_channel:
          'Kein Kanal dieses Typs ist eingerichtet und aktiviert. Fügen Sie auf der Registerkarte „Kanäle“ einen hinzu oder aktivieren Sie einen.',
        no_recipient:
          'Das Konto der Person hat keine Adresse und kein Gerät für diesen Kanal.',
      },
    },
    channel: 'Kanal',
    kind: 'Benachrichtigungsvorlage',
    time: 'Zeit',
    ranges: {
      '24h': 'Letzte 24 Stunden',
      '7d': 'Letzte 7 Tage',
      '30d': 'Letzte 30 Tage',
      all: 'Gesamter Zeitraum',
    },
    search: 'Empfänger, Benachrichtigungs-ID, Quellname oder -ID (exakt)',
    columns: {
      time: 'Zeit',
      notification: 'Benachrichtigung',
      channel: 'Kanal',
      recipient: 'Empfänger',
      result: 'Ergebnis',
      attempts: 'Versuche',
    },
    directSend: 'Direktversand',
    empty: 'Keine Zustellungen entsprechen diesen Filtern',
    details: 'Zustellungsdetails',
    source: 'Quelle',
    idempotencyKey: 'Idempotenzschlüssel',
    nextRun: 'Nächster Versuch',
    lastError: 'Letzter Fehler',
    howToFix: 'So beheben Sie es',
    unknownHint:
      'Der Anbieter hat das Ergebnis nicht bestätigt. Die Nachricht wurde möglicherweise zugestellt; bei einem erneuten Versuch könnte sie doppelt ankommen.',
    attempts: 'Versuche',
    attempt: 'Versuch {{sequence}}',
    noAttempts: 'Noch keine Versuche',
    audits: 'Verlauf der Wiederholungen',
    retry: 'Erneut versuchen',
    retryHint:
      'Nur fehlgeschlagene Zustellungen können erneut versucht werden.',
    retryTitle: 'Zustellung erneut versuchen',
    retryDescription:
      'Sendet diese Zustellung erneut über {{channel}}. Der Grund wird im Verlauf der Wiederholungen gespeichert.',
    reason: 'Grund',
    retryFailed: 'Die Zustellung konnte nicht erneut versucht werden.',
    allChannels: 'Alle Kanäle',
    allKinds: 'Alle Benachrichtigungsvorlagen',
    clearFilters: 'Filter zurücksetzen',
    clearSearch: 'Suche löschen',
    copied: 'Kopiert',
    copy: '{{value}} kopieren',
    deliveryId: 'Zustellungs-ID',
    notificationId: 'Benachrichtigungs-ID',
    emptyHint:
      'Zustellungen erscheinen hier, sobald Benachrichtigungen gesendet werden.',
    emptyTitle: 'Noch keine Zustellungen',
    noResults: 'Keine Zustellungen entsprechen diesen Filtern',
    reasonPlaceholder: 'Zum Beispiel: SMTP-Passwort aktualisiert',
    recipientLabel: 'an',
    retried: 'Die Zustellung wurde erneut übermittelt',
    total: '{{count}} insgesamt',
    errors: {
      authentication: 'Authentifizierung fehlgeschlagen',
      channel: 'Kanal nicht verfügbar',
      configuration: 'Kanalkonfiguration ungültig',
      content: 'Nachrichteninhalt abgelehnt',
      interrupted:
        'Verarbeitung unterbrochen, Ergebnis beim Anbieter unbekannt',
      network: 'Netzwerkfehler',
      provider: 'Anbieter nicht verfügbar',
      providerTimeout: 'Zeitüberschreitung, Ergebnis beim Anbieter unbekannt',
      rateLimit: 'Vom Anbieter gedrosselt',
      recipient: 'Empfänger abgelehnt',
      storage: 'Speicherfehler',
      timeout: 'Zeitüberschreitung bei der Anfrage',
      unknown: 'Zustellung fehlgeschlagen',
    },
    emptyInRange: 'Keine Zustellungen in diesem Zeitraum',
    emptyInRangeHint:
      'Wählen Sie einen längeren Zeitraum, um ältere Zustellungen zu sehen.',
  },
  preferences: {
    title: 'Benachrichtigungen',
    description:
      'Wählen Sie, wo Sie die einzelnen Benachrichtigungen erhalten. Änderungen werden automatisch gespeichert.',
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
    notification: 'Benachrichtigung',
    required: 'Immer gesendet',
    requiredHint:
      'Mit „Immer gesendet“ gekennzeichnete Kanäle legt die Richtlinie der Benachrichtigung fest; sie lassen sich nicht ausschalten.',
    notSent: 'Wird über diesen Kanal nicht gesendet',
    empty: 'Es gibt noch keine Benachrichtigungen mit anpassbaren Kanälen',
    emptyHint:
      'Hier erscheinen Benachrichtigungen, für die installierte Plugins Ihnen die Wahl der Kanäle lassen. Benachrichtigungen, deren Kanal der Absender wählt, etwa Einladungen, sind nicht aufgeführt.',
    saveFailed: 'Ihre Auswahl konnte nicht gespeichert werden.',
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
    selectedCount: '{{selected}} von {{total}} Zeilen ausgewählt',
  },
};

export default deDE;
