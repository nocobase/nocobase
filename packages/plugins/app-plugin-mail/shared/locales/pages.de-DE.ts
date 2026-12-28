import type { MailPagesResource } from './pages.en-US.js';

const pagesDeDE: MailPagesResource = {
  navigation: {
    mail: 'Postfächer',
    mailTeam: 'Team-Postfächer',
    mailAccounts: 'E-Mail-Einstellungen',
    mailAccountsDescription:
      'Verbinden Sie Ihre Postfächer und verwalten Sie Signaturen, Vorlagen und Etiketten.',
    mailSettings: 'Postfächer',
    mailAdministration: 'E-Mail-Verwaltung',
    mailSettingsDescription:
      'E-Mail-Anbieter, der Status jedes Kontos sowie Synchronisierungs- und Sendeprotokolle.',
  },
  access: {
    denied: 'Sie dürfen diese E-Mail-Daten nicht ansehen.',
    workspace: {
      title: 'Postfächer',
      actions: { use: 'Postfach verwenden', send: 'E-Mails senden' },
    },
    section: 'Postfächer',
    team: {
      title: 'Team-Postfächer',
      description:
        'Synchronisierte E-Mails der Mitglieder, ohne nicht gesendete Entwürfe.',
      actions: {
        view: 'Anzeigen',
        process: 'Bearbeiten',
        processDescription:
          'Lesestatus ändern, markieren, archivieren; über die API verschieben oder löschen',
      },
    },
    settings: {
      title: 'Postfächer',
      actions: {
        read: 'Anzeigen',
        manage: 'Verwalten',
        manageDescription:
          'Synchronisierungen und Sendungen der Mitglieder wiederholen und abbrechen',
      },
    },
    configuration: {
      title: 'Postfach-Konfiguration',
      actions: {
        manage: 'Einstellungen ändern',
        manageDescription: 'Provider und Laufzeiteinstellungen ändern',
      },
    },
  },
  pages: {
    loading: 'Wird geladen…',
    empty: 'Nichts anzuzeigen.',
    member: 'Mitglied',
    allMembers: 'Alle Mitglieder',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} muss neu verbunden werden: Bis dahin wird nichts synchronisiert oder gesendet.',
      reauthorize: 'In „E-Mail-Einstellungen“ neu verbinden',
      needsReauthorization: 'Erneute Autorisierung erforderlich',
    },
    accounts: {
      title: 'E-Mail-Einstellungen',
      description:
        'Verbinden Sie Ihre Postfächer, um E-Mails zu senden und zu empfangen. Mitglieder, die Team-Postfächer anzeigen dürfen, können Ihre synchronisierten E-Mails lesen, nicht jedoch nicht gesendete Entwürfe. Mitglieder, die sie bearbeiten dürfen, können außerdem den Lesestatus und Markierungen ändern, E-Mails archivieren und sie über die API verschieben oder löschen.',
      reauthorizationNotice:
        'Die Autorisierung von {{addresses}} wird nicht mehr akzeptiert: Es wird nichts synchronisiert oder gesendet, bis Sie das Konto mit demselben Anbieter neu verbinden.',
      reauthorize: 'Neu verbinden',
      tabs: {
        accounts: 'Konten',
        signatures: 'Signaturen',
        templates: 'Vorlagen',
        labels: 'Etiketten',
        activity: 'Aktivität',
      },
    },
    activity: {
      sends: 'Sendungen',
      syncs: 'Synchronisierungen',
      emptySends: 'Noch keine Sendungen',
      emptySendsHint:
        'Hier erscheinen die aus dieser App gesendeten Nachrichten mit ihrem Ergebnis.',
      emptySyncs: 'Noch keine Synchronisierungen',
      emptySyncsHint:
        'Hier erscheint jede Synchronisierung Ihrer Konten mit ihrem Ergebnis.',
    },
    logs: {
      started: 'Gestartet',
      time: 'Zeit',
      account: 'Konto',
      accountMember: 'Konto · Mitglied',
      mode: 'Modus',
      initial: 'Erste Synchronisierung',
      incremental: 'Inkrementell',
      result: 'Ergebnis',
      allResults: 'Alle Ergebnisse',
      detail: 'Details',
      reason: 'Grund',
      processed_one: '{{count}} Nachricht',
      processed_other: '{{count}} Nachrichten',
      subject: 'Betreff',
      recipients: 'Empfänger',
      recipientCount: 'Empfänger',
      bulk: 'Massenversand',
      bulkCount: '{{count}} (Massenversand)',
      showRecipients: 'Empfänger anzeigen',
      hideRecipients: 'Empfänger ausblenden',
      scheduled: 'Geplant',
      retry: 'Wiederholen',
      cancel: 'Abbrechen',
      window: 'Zeitraum',
      windows: {
        day: 'Letzte 24 Stunden',
        week: 'Letzte 7 Tage',
        month: 'Letzte 30 Tage',
        all: 'Gesamter Zeitraum',
      },
    },
    team: {
      anyFolder: 'Alle Ordner',
      anyReadState: 'Gelesen und ungelesen',
      attachments: 'Anhänge ({{count}})',
      batchActions: 'Aktionen für ausgewählte Nachrichten',
      cancel: 'Abbrechen',
      cc: 'Cc',
      clearSelection: 'Auswahl aufheben',
      confirmArchive_one: '{{count}} Nachricht archivieren?',
      confirmArchive_other: '{{count}} Nachrichten archivieren?',
      confirmDescription:
        'Dies ändert die Postfächer der Mitglieder. Die Änderungen werden sofort an ihre E-Mail-Anbieter gesendet.',
      confirmMarkRead_one: '{{count}} Nachricht als gelesen markieren?',
      confirmMarkRead_other: '{{count}} Nachrichten als gelesen markieren?',
      download: '{{name}} herunterladen',
      folder: 'Ordner',
      from: 'Von',
      hasAttachments: 'Hat Anhänge',
      nextMessage: 'Nächste Nachricht',
      participantInvalid:
        'Geben Sie eine vollständige E-Mail-Adresse oder @domain ein. Bis dahin wird nicht gefiltert.',
      position: '{{index}} von {{total}}',
      previousMessage: 'Vorherige Nachricht',
      read: 'Gelesen',
      readState: 'Lesestatus',
      received: 'Empfangen',
      resetFilters: 'Filter zurücksetzen',
      filter: 'Filter',
      removeFilter: 'Filter {{value}} entfernen',
      selectedCount: '{{count}} ausgewählt',
      sent: 'Gesendet',
      starredOnly: 'Nur markierte',
      to: 'An',
      unread: 'Ungelesen',
      title: 'Team-Postfächer',
      description:
        'Lesen Sie die von Mitgliedern synchronisierten E-Mails für Übergaben und Compliance-Prüfungen. Das Öffnen einer Nachricht markiert sie nicht als gelesen, und Sie können nicht antworten.',
      account: 'Konto',
      allAccounts: 'Alle Konten',
      participant: 'Adresse oder @Domain',
      keyword: 'Stichwort im Betreff',
      memberAccount: 'Mitglied · Konto',
      counterpart: 'Mit',
      selectAll: 'Alle auf dieser Seite auswählen',
      empty: 'Keine passenden synchronisierten E-Mails',
      readOnly: 'Nur lesend. Das Öffnen markiert sie nicht als gelesen.',
      applied: '{{succeeded}} aktualisiert, {{failed}} fehlgeschlagen.',
      actions: {
        markUnread: 'Als ungelesen markieren',
        unstar: 'Markierung entfernen',
        markRead: 'Als gelesen markieren',
        star: 'Markieren',
        archive: 'Archivieren',
      },
    },
    settings: {
      title: 'Postfächer',
      description:
        'Die E-Mail-Anbieter, die Mitglieder verbinden können, und der Verbindungs-, Synchronisierungs- und Sendestatus jedes Kontos. Hier werden keine Nachrichteninhalte angezeigt.',
      refresh: 'Aktualisieren',
      retry: 'Erneut versuchen',
      close: 'Schließen',
      copy: 'Kopieren',
      copied: 'Kopiert',
      copyItem: '{{item}} kopieren',
      callbackUrl: 'OAuth-Weiterleitungs-URL',
      copyCallbackUrl: 'OAuth-Weiterleitungs-URL kopieren',
      howToChange: 'So ändern Sie es',
      set: 'Festgelegt',
      notSet: 'Nicht festgelegt',
      on: 'Ein',
      off: 'Aus',
      clearSearch: 'Suche löschen',
      clearFilters: 'Filter zurücksetzen',
      locked:
        'Von der Bereitstellung festgelegt und nur in deren Konfiguration änderbar.',
      noMatches: 'Keine Treffer',
      tabs: {
        providers: 'Anbieter',
        accounts: 'Konten',
        syncRuns: 'Synchronisierungsprotokolle',
        submissions: 'Sendeprotokolle',
        runtime: 'Laufzeitkonfiguration',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'Outlook.com und Hotmail akzeptieren keine Passwörter mehr über IMAP/SMTP. Wählen Sie dafür stattdessen den Typ Microsoft 365 (OAuth).',
      alerts: {
        reauthorization_one:
          '{{count}} Konto muss neu autorisiert werden und synchronisiert oder sendet erst wieder, wenn sein Mitglied es neu verbindet',
        reauthorization_other:
          '{{count}} Konten müssen neu autorisiert werden und synchronisieren oder senden erst wieder, wenn ihre Mitglieder sie neu verbinden',
        syncFailures_one:
          '{{count}} Synchronisierung ist in den letzten 24 Stunden fehlgeschlagen',
        syncFailures_other:
          '{{count}} Synchronisierungen sind in den letzten 24 Stunden fehlgeschlagen',
        sendFailures_one:
          '{{count}} Sendevorgang ist in den letzten 24 Stunden fehlgeschlagen',
        sendFailures_other:
          '{{count}} Sendevorgänge sind in den letzten 24 Stunden fehlgeschlagen',
        separator: '; ',
        join: '{{items}}.',
        showAccounts: 'Konten anzeigen',
        showSyncFailures: 'Fehlgeschlagene Synchronisierungen anzeigen',
        showSendFailures: 'Fehlgeschlagene Sendevorgänge anzeigen',
        dismiss: 'Fehlerhinweise schließen',
      },
      notes: {
        certificateCheckOff:
          'Die TLS-Zertifikatsprüfung ist ausgeschaltet (rejectUnauthorized: false). Nur für selbstsignierte Zertifikate im internen Netz verwenden, sonst können Verbindungen abgefangen werden.',
        reauthorization_one:
          '{{count}} Konto muss von seinem Mitglied neu autorisiert werden.',
        reauthorization_other:
          '{{count}} Konten müssen von ihren Mitgliedern neu autorisiert werden.',
        disabledWithAccounts_one:
          'Deaktiviert; {{count}} verbundenes Konto synchronisiert und sendet nicht mehr.',
        disabledWithAccounts_other:
          'Deaktiviert; {{count}} verbundene Konten synchronisieren und senden nicht mehr.',
        secretMissing:
          '{{secret}} ist nicht festgelegt, daher können Mitglieder keine Verbindung herstellen.',
        noPushTopic:
          'Kein pushTopicName: Neue E-Mails werden im Synchronisierungsintervall abgerufen.',
      },
      providers: {
        disabled: 'Deaktiviert',
        accountCount_one: '{{count}} Konto',
        accountCount_other: '{{count}} Konten',
        view: 'Anzeigen',
        howToAdd: 'Anbieter hinzufügen',
        emptyTitle: 'Noch keine E-Mail-Anbieter',
        add: 'Anbieter hinzufügen',
        search: 'Anbieter suchen',
        allTypes: 'Alle Typen',
        allStatuses: 'Alle Status',
        actionsFor: 'Aktionen für {{name}}',
        edit: 'Bearbeiten',
        enable: 'Aktivieren',
        disable: 'Deaktivieren',
        delete: 'Löschen',
        saved: '{{name}} gespeichert',
        enabledDone: '{{name}} aktiviert',
        disabledDone: '{{name}} deaktiviert',
        deleted: '{{name}} gelöscht',
        disableTitle: '{{name}} deaktivieren?',
        deleteTitle: '{{name}} löschen?',
        deleteDescription:
          'Mitglieder können darüber keine Postfächer mehr verbinden.',
        inUseTitle: '{{name}} wird verwendet',
        disableDescription_one:
          '{{count}} verbundenes Konto synchronisiert und sendet nicht mehr, bis Sie den Anbieter wieder aktivieren.',
        disableDescription_other:
          '{{count}} verbundene Konten synchronisieren und senden nicht mehr, bis Sie den Anbieter wieder aktivieren.',
        inUseDescription_one:
          '{{count}} Konto ist noch verbunden. Das Mitglied muss es zuerst entfernen.',
        inUseDescription_other:
          '{{count}} Konten sind noch verbunden. Die Mitglieder müssen sie zuerst entfernen.',
        emptyHint:
          'Mitglieder können ihre Postfächer verbinden, sobald ein Anbieter hinzugefügt wurde.',
      },
      provider: {
        title: 'Anbieterkonfiguration',
        name: 'Name',
        type: 'Typ',
        status: 'Status',
        enabled: 'Aktiviert',
        accounts: 'Verbundene Konten',
        settings: 'Einstellungen',
        capabilities: 'Funktionen',
        key: 'Konfigurationsschlüssel',
        copyKey: 'Konfigurationsschlüssel kopieren',
        sentCopyServer: 'Vom Mailserver gespeichert',
        sentCopyClient: 'Von der Anwendung in {{folder}} gespeichert',
        noPushTopic:
          'Nicht festgelegt; neue E-Mails werden im Synchronisierungsintervall abgerufen',
        quotaPerUser_one: '{{count}} Einheit pro Benutzer und Minute',
        quotaPerUser_other: '{{count}} Einheiten pro Benutzer und Minute',
        quotaPerProject_one: '{{count}} Einheit pro Projekt und Minute',
        quotaPerProject_other: '{{count}} Einheiten pro Projekt und Minute',
        defaultQuota: 'Gmail-Standardwerte',
        noSettings:
          'Für diesen Anbieter gibt es keine anzuzeigenden Einstellungen.',
        fields: {
          imap: 'IMAP-Server',
          smtp: 'SMTP-Server',
          certificateCheck: 'Zertifikatsprüfung',
          sentCopy: 'Kopien gesendeter E-Mails',
          clientId: 'Client-ID',
          clientSecret: 'Client-Secret',
          pushTopic: 'Push-Topic',
          quota: 'Kontingent',
          tenant: 'Mandant',
          password: 'Passwort',
          apiKey: 'API-Schlüssel',
          secret: 'Secret',
        },
      },
      guide: {
        title: 'In config.yml konfigurieren',
        description:
          'Einstellungen in config.yml gelten nach einem Neustart der Anwendung.',
        configYml: 'config.yml',
        environment: 'Umgebungsvariablen',
        prompt: 'Prompt für einen Entwicklungs-Agenten',
        'imap-smtp': {
          step1:
            'Ermitteln Sie Adressen, Ports und Verschlüsselung der IMAP- und SMTP-Server Ihres Maildienstes.',
          step2:
            'Fügen Sie wie unten gezeigt eine Instanz unter mail.providers in config.yml hinzu und starten Sie die Anwendung neu.',
          step3:
            'Mitglieder verbinden sich unter Postfächer › E-Mail-Einstellungen mit ihrer eigenen Adresse und ihrem Passwort; hier wird kein gemeinsames Secret gespeichert.',
          prompt:
            'Füge dieser NocoBase-3-Anwendung einen IMAP-/SMTP-E-Mail-Anbieter hinzu:\n- Lege unter mail.providers in config.yml eine Instanz mit type: imap-smtp an\n- Trage host, port und secure für imap und smtp unseres Maildienstes ein und lass die Zertifikatsprüfung eingeschaltet\n- Wenn der SMTP-Server gesendete E-Mails nicht speichert, setze sentCopyMode: client und sentFolder\nPrüfe anschließend, dass die Konfiguration die Startvalidierung besteht.',
        },
        gmail: {
          step1:
            'Aktivieren Sie in der Google Cloud Console die Gmail API und erstellen Sie einen OAuth-Client vom Typ „Webanwendung“.',
          step2:
            'Tragen Sie die unten stehende OAuth-Weiterleitungs-URL als autorisierten Weiterleitungs-URI ein.',
          step3:
            'Tragen Sie Client-ID und Client-Secret wie unten direkt in config.yml ein und starten Sie die Anwendung neu. config.yml ist eine private Serverdatei: Committen Sie sie nicht ins Repository.',
          prompt:
            'Füge dieser NocoBase-3-Anwendung Gmail als Mail-Provider hinzu:\n- Lege unter mail.providers in config.yml eine Instanz gmail mit type: gmail an\n- Trage die Werte für clientId und clientSecret direkt in config.yml ein; sie ist eine private Serverdatei, also committe sie nie ins Repository. Verwaltet diese Anwendung ihre Servereinstellungen anders, ordne die Werte über diesen Mechanismus zu\n- Nenne mir die OAuth-Weiterleitungs-URL, die in der Google Cloud Console registriert werden muss: {{callbackUrl}}\n- Erkläre für Echtzeit-Push, wie pushTopicName und mail.pushWebhookUrl gesetzt werden müssen\nPrüfe anschließend, dass die Konfiguration die Startvalidierung besteht.',
        },
        microsoft: {
          step1:
            'Registrieren Sie im Microsoft Entra Admin Center eine Anwendung und fügen Sie eine Webplattform hinzu.',
          step2:
            'Tragen Sie die unten stehende OAuth-Weiterleitungs-URL als Umleitungs-URI ein und erstellen Sie einen geheimen Clientschlüssel.',
          step3:
            'Tragen Sie die Anwendungs-ID (Client-ID) und das Secret wie unten direkt in config.yml ein und starten Sie die Anwendung neu. config.yml ist eine private Serverdatei: Committen Sie sie nicht ins Repository.',
          prompt:
            'Füge dieser NocoBase-3-Anwendung Microsoft 365 als Mail-Provider hinzu:\n- Lege unter mail.providers in config.yml eine Instanz microsoft mit type: microsoft an\n- Trage die Werte für clientId und clientSecret direkt in config.yml ein; sie ist eine private Serverdatei, also committe sie nie ins Repository. Verwaltet diese Anwendung ihre Servereinstellungen anders, ordne die Werte über diesen Mechanismus zu\n- Setze tenant auf common, organizations oder unsere Verzeichnis-ID (Mandanten-ID)\n- Nenne mir die OAuth-Weiterleitungs-URL, die in Microsoft Entra registriert werden muss: {{callbackUrl}}\nPrüfe anschließend, dass die Konfiguration die Startvalidierung besteht.',
        },
        runtime: {
          step1:
            'Legen Sie Laufzeiteinstellungen direkt unter mail in config.yml fest oder mit den MAIL_*-Umgebungsvariablen unten; eine Umgebungsvariable hat Vorrang vor config.yml.',
          step2:
            'Bewahren Sie das Push-Secret nur in einer Umgebungsvariable auf.',
          step3: 'Starten Sie die Anwendung neu, damit die Änderung wirkt.',
          prompt:
            'Passe die E-Mail-Laufzeitkonfiguration dieser NocoBase-3-Anwendung an:\n- Ändere die Einstellungen unter mail in config.yml oder die passenden MAIL_*-Umgebungsvariablen\n- Bewahre Secrets wie MAIL_PUSH_WEBHOOK_SECRET nur in Umgebungsvariablen auf\nPrüfe anschließend, dass die Konfiguration die Startvalidierung besteht, und liste die Änderungen auf.',
        },
        custom: {
          step1:
            '{{title}} wird von einem Plugin dieser Anwendung registriert. Die Einstellungen finden Sie in der Dokumentation dieses Plugins.',
          step2:
            'Fügen Sie unter mail.providers in config.yml eine Instanz mit type: {{type}} hinzu und starten Sie die Anwendung neu.',
          step3: '',
          prompt:
            'Füge dieser NocoBase-3-Anwendung einen Mail-Provider vom Typ {{type}} ({{title}}) hinzu:\n- Lege unter mail.providers in config.yml eine Instanz mit type: {{type}} an\n- Trage die Einstellungen ein, die das registrierende Plugin verlangt; config.yml ist eine private Serverdatei, also committe sie nie ins Repository\nPrüfe anschließend, dass die Konfiguration die Startvalidierung besteht.',
        },
      },
      accounts: {
        filter: {
          all: 'Alle',
        },
        statuses: {
          active: 'Aktiv',
          reauthorizationRequired: 'Neue Autorisierung nötig',
          connecting: 'Wird verbunden',
          suspended: 'Deaktiviert',
          revoked: 'Autorisierung widerrufen',
          removing: 'Wird entfernt',
          removalFailed: 'Entfernen fehlgeschlagen',
        },
        provider: 'Anbieter',
        allProviders: 'Alle Anbieter',
        search: 'Mitglied oder Adresse',
        lastSynced: 'Zuletzt synchronisiert',
        status: 'Status',
        showRuns: 'Synchronisierungsprotokolle',
        showRunsOf: 'Synchronisierungsprotokolle von {{address}}',
        empty: 'Noch hat kein Mitglied ein Konto verbunden',
        note: 'Administratoren können Konten von Mitgliedern weder autorisieren noch entfernen. Ein Mitglied verbindet sein Konto unter Postfächer › E-Mail-Einstellungen selbst neu.',
        emptyHint:
          'Konten erscheinen hier, sobald Mitglieder ihre Postfächer verbinden.',
      },
      logs: {
        accountFilter: 'Konto: {{address}}',
        removeAccountFilter: 'Kontofilter entfernen',
        asOf: 'Stand {{time}}; bleibt beim Blättern gleich',
        empty: 'Keine Einträge in diesem Zeitraum',
        keep: 'Zurück',
        retrySyncTitle: 'Diese Synchronisierung wiederholen?',
        retrySyncDescription:
          'Für das Konto dieses Mitglieds startet eine neue Synchronisierung.',
        retrySyncDone: 'Synchronisierung neu gestartet.',
        cancelSyncTitle: 'Diese Synchronisierung abbrechen?',
        cancelSyncDescription:
          'Der Lauf stoppt. Bereits importierte Nachrichten bleiben erhalten, und die nächste automatische Synchronisierung setzt dort fort.',
        cancelSync: 'Synchronisierung abbrechen',
        cancelSyncDone: 'Synchronisierung abgebrochen.',
        retrySendTitle: 'Diese Nachricht erneut senden?',
        retrySendDescription:
          'Die Nachricht wird erneut aus dem Konto dieses Mitglieds an den Anbieter übergeben.',
        retryUnknownDescription:
          'Es ist unklar, ob der Anbieter den ersten Versuch angenommen hat; Empfänger erhalten die Nachricht möglicherweise doppelt.',
        retrySend: 'Erneut senden',
        retrySendDone: 'Die Nachricht wurde erneut zum Senden eingereiht.',
        cancelSendTitle: 'Diesen Sendevorgang abbrechen?',
        cancelSendDescription:
          'Die Nachricht wird nicht gesendet. Das Mitglied findet sie weiterhin in seinem Sendeverlauf.',
        cancelSend: 'Senden abbrechen',
        cancelSendDone: 'Sendevorgang abgebrochen.',
        emptyHint:
          'Wählen Sie einen längeren Zeitraum, um ältere Einträge zu sehen.',
      },
      runtime: {
        groups: {
          sync: 'Synchronisierung und Protokolle',
          oauth: 'Gmail und Microsoft 365 verbinden',
          push: 'Neue E-Mails sofort empfangen',
        },
        automaticSyncInterval: 'Automatisches Synchronisierungsintervall',
        automaticSyncIntervalEffect:
          'Wie oft jedes Postfach auf neue E-Mails geprüft wird.',
        syncBatchSize: 'Nachrichten pro Synchronisierungsstapel',
        syncBatchSizeEffect:
          'Wie viele Nachrichten auf einmal abgerufen werden. Verringern Sie den Wert, wenn ein Anbieter Anfragen begrenzt.',
        logRetention: 'Protokollaufbewahrung',
        logRetentionEffect:
          'Wie lange Synchronisierungs- und Sendeprotokolle aufbewahrt werden; 0 bewahrt sie unbegrenzt auf. E-Mails werden nie gelöscht.',
        oauthCallbackUrl: 'OAuth-Weiterleitungs-URL',
        oauthCallbackUrlEffect:
          'Tragen Sie sie in der Google- oder Microsoft-Konsole ein, wenn Sie einen Gmail- oder Microsoft-365-Anbieter hinzufügen.',
        oauthReturnUrl: 'Seite nach dem Verbinden',
        oauthReturnUrlEffect:
          'Wohin Mitglieder nach dem Verbinden eines Postfachs gelangen.',
        minutes_one: '{{count}} Minute',
        minutes_other: '{{count}} Minuten',
        days_one: '{{count}} Tag',
        days_other: '{{count}} Tage',
        keepForever: 'Unbegrenzt aufbewahrt',
        minutesUnit: 'Minuten',
        messagesUnit: 'Nachrichten',
        daysUnit: 'Tage',
        saved: 'Einstellungen gespeichert',
        push: 'Neue E-Mails sofort empfangen',
        pushEffect:
          'Gmail und Microsoft 365 melden neue E-Mails sofort statt erst bei der nächsten Prüfung. Erfordert eine öffentliche HTTPS-Adresse.',
        pushAddress: 'Adresse für die Benachrichtigungen',
        pushGmailAddress: 'In Google Cloud einzutragende Adresse',
        pushGmailTokenHint:
          'Verwenden Sie sie als Endpunkt eines authentifizierten Pub/Sub-Push-Abos, das als das konfigurierte Dienstkonto signiert.',
        pushGmailHint:
          'Kopieren Sie sie vor dem Speichern in Ihr Pub/Sub-Push-Abonnement; sie wird nicht erneut angezeigt.',
        pushGmailTopic:
          '{{name}} benötigt außerdem ein Push-Thema unter „Erweitert“ beim Bearbeiten.',
        pushRegenerate: 'Neue Adresse erzeugen',
        pushGmailNeedsAddress:
          'Geben Sie oben eine gültige Adresse ein, um die Adresse für Google Cloud zu erhalten.',
        copyPushGmailAddress: 'Adresse für {{name}} kopieren',
        copyPushAddress:
          'Adresse kopieren, die die Benachrichtigungen empfängt',
        setByEnvironment: 'Durch die Umgebungsvariable {{name}} festgelegt',
      },
      change: {
        reverted:
          'Geleerte Felder verwenden den bei der Bereitstellung festgelegten Wert.',
        shadowed:
          'Noch nicht wirksam: Die Umgebungsvariable {{name}} hat Vorrang.',
        overridden: 'Noch nicht wirksam: Die Bereitstellung hat Vorrang.',
        restart: 'Wird nach einem Neustart der Anwendung wirksam.',
      },
      form: {
        addTitle: 'Anbieter hinzufügen',
        editTitle: 'Anbieter bearbeiten',
        save: 'Speichern',
        discard: 'Änderungen verwerfen',
        unsaved: 'Nicht gespeicherte Änderungen',
        cancel: 'Abbrechen',
        keepSecret: 'Unverändert',
        conflict:
          'Jemand anderes hat die Konfiguration zuerst geändert. Sie wurde neu geladen; speichern Sie erneut, um Ihre Änderungen zu übernehmen.',
        preset: 'Vorlage',
        presetCustom: 'Benutzerdefiniert',
        presetHints: {
          'gmail-imap':
            'Mitglieder aktivieren die Bestätigung in zwei Schritten und verbinden sich mit einem App-Passwort. Für Teams oder Google Workspace empfiehlt sich der Typ Gmail (OAuth).',
          'yahoo-mail':
            'Mitglieder verbinden sich mit einem App-Passwort, das sie in den Sicherheitseinstellungen ihres Yahoo-Kontos erzeugen.',
          'icloud-mail':
            'SMTP funktioniert nur über Port 587 mit STARTTLS; das ist bereits eingetragen. Mitglieder verbinden sich mit einem anwendungsspezifischen Apple-Passwort.',
          'zoho-mail':
            'Eingetragen sind die Server für US-Konten (.com). Ändern Sie für Konten in der EU, Indien oder China die Endung des Hosts in .eu, .in oder .com.cn.',
          fastmail:
            'Mitglieder verbinden sich mit einem App-Passwort, das sie in den Fastmail-Einstellungen für Drittanbieter-Apps erstellen.',
          'tencent-exmail':
            'Mitglieder aktivieren zuerst IMAP/SMTP in ihrem Webmail und verbinden sich dann mit einem Autorisierungscode oder einem Client-Passwort.',
          'aliyun-qiye':
            'Mitglieder aktivieren zuerst IMAP/SMTP in ihrem Webmail und verbinden sich dann mit einem Autorisierungscode oder einem Client-Passwort.',
          'qq-mail':
            'Mitglieder aktivieren zuerst IMAP/SMTP in ihrem Webmail und verbinden sich dann mit einem Autorisierungscode oder einem Client-Passwort.',
          custom:
            'Geben Sie die Serveradressen, Ports und die Verschlüsselung Ihres E-Mail-Dienstes ein.',
        },
        typeFixed:
          'Der Typ kann nach dem Hinzufügen nicht mehr geändert werden.',
        advanced: 'Erweitert',
        port: 'Port',
        encryption: 'Verschlüsselung',
        sentCopyServer: 'Vom Mailserver gespeichert',
        sentCopyClient: 'Von der Anwendung gespeichert',
        sentFolder: 'Gesendet-Ordner',
        verifyCertificate: 'Serverzertifikat prüfen',
        quotaProject: 'Kontingentprojekt',
        quotaPerUser: 'Einheiten pro Benutzer und Minute',
        quotaPerProject: 'Einheiten pro Projekt und Minute',
        errors: {
          required: 'Dieses Feld ist erforderlich.',
          nameTaken: 'Dieser Name wird bereits verwendet.',
          port: 'Geben Sie einen Port von 1 bis 65535 ein.',
          positiveInteger: 'Geben Sie eine ganze Zahl über 0 ein.',
          range: 'Geben Sie eine ganze Zahl von {{min}} bis {{max}} ein.',
          https:
            'Geben Sie eine öffentliche Adresse ein, die mit https:// beginnt.',
          returnPage:
            'Geben Sie einen Pfad wie /main/mailboxes/accounts oder eine vollständige Adresse ein.',
          tooLong: 'Geben Sie höchstens {{max}} Zeichen ein.',
          secretMissing:
            'Es ist kein Client-Secret gespeichert, daher können Mitglieder keine Verbindung herstellen. Geben Sie eines ein.',
        },
      },
    },
  },
};

export default pagesDeDE;
