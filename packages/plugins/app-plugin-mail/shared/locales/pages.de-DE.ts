import type { MailPagesResource } from './pages.en-US.js';

const pagesDeDE: MailPagesResource = {
  navigation: {
    mail: 'E-Mail',
    mailTeam: 'Team-E-Mail',
    mailAccounts: 'E-Mail-Konten',
    mailAccountsDescription:
      'Verbinden Sie Ihre Postfächer und verwalten Sie Signaturen, Vorlagen und Etiketten.',
    mailSettings: 'Postfachverbindungen',
    mailSettingsDescription:
      'E-Mail-Anbieter, der Status jedes Kontos sowie Synchronisierungs- und Sendeprotokolle.',
  },
  access: {
    denied: 'Sie dürfen diese E-Mail-Daten nicht ansehen.',
    workspace: {
      title: 'E-Mail-Arbeitsbereich',
      actions: { use: 'Postfach verwenden', send: 'E-Mails senden' },
    },
    section: 'E-Mail',
    team: {
      title: 'Team-E-Mail',
      description: 'Synchronisierte E-Mails der Mitglieder, nur lesend.',
      actions: {
        view: 'Anzeigen',
        process: 'Bearbeiten (als gelesen markieren, markieren, archivieren)',
      },
    },
    settings: {
      sessionRequired:
        'Die Verwaltung von E-Mail-Aufträgen erfordert eine Anmeldung.',
      title: 'Postfachverbindungen',
      actions: {
        read: 'Anzeigen',
        manage:
          'Verwalten (Synchronisierungen und Sendungen der Mitglieder wiederholen und abbrechen)',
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
      reauthorize: 'In E-Mail-Konten neu verbinden',
      needsReauthorization: 'erneute Autorisierung erforderlich',
    },
    accounts: {
      title: 'E-Mail-Konten',
      description:
        'Verbinden Sie Ihre Postfächer, um in E-Mail zu senden und zu empfangen. Nur Sie sehen Ihre E-Mails; Personen mit Zugriff auf Team-E-Mail können sie lesen, ohne sie zu ändern.',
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
      processed: '{{count}} Nachrichten',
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
      confirmArchive: '{{count}} Nachrichten archivieren?',
      confirmDescription:
        'Dies ändert die Postfächer der Mitglieder und bei der nächsten Synchronisierung auch ihre E-Mail-Anbieter.',
      confirmMarkRead: '{{count}} Nachrichten als gelesen markieren?',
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
      title: 'Team-E-Mail',
      description:
        'Lesen Sie die von Mitgliedern synchronisierten E-Mails für Übergaben und Compliance-Prüfungen. Das Öffnen einer Nachricht markiert sie nicht als gelesen, und Sie können nicht antworten.',
      account: 'Konto',
      allAccounts: 'Alle Konten',
      participant: 'Adresse oder @Domain',
      keyword: 'Stichwort im Betreff',
      memberAccount: 'Mitglied · Konto',
      counterpart: 'Mit',
      selectAll: 'Alle auf dieser Seite auswählen',
      empty: 'Keine passenden synchronisierten E-Mails.',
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
      title: 'Postfachverbindungen',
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
      noMatches: 'Keine Treffer',
      tabs: {
        providers: 'Anbieter',
        accounts: 'Konten',
        syncRuns: 'Synchronisierungsprotokolle',
        submissions: 'Sendeprotokolle',
        runtime: 'Laufzeitkonfiguration',
      },
      sources: {
        environment: 'Umgebungsvariable',
        config: 'config.yml',
        default: 'Standard',
        code: 'Code',
        unknown: 'Unbekannt',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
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
        attention: 'Prüfen',
        disabled: 'Deaktiviert',
        accountCount_one: '{{count}} Konto',
        accountCount_other: '{{count}} Konten',
        reauthorization: '{{count}} brauchen neue Autorisierung',
        allHealthy: 'Alle in Ordnung',
        view: 'Anzeigen',
        viewNamed: '{{name}} anzeigen',
        howTo: 'Anbieter hinzufügen oder ändern',
        howToAdd: 'Anbieter hinzufügen',
        emptyTitle: 'Noch keine E-Mail-Anbieter',
        emptyDescription:
          'Mitglieder brauchen einen Anbieter, bevor sie unter Persönliche Einstellungen › E-Mail-Konten ein Postfach verbinden können. Fügen Sie Anbieter unter mail.providers in config.yml hinzu und starten Sie die Anwendung neu.',
      },
      provider: {
        title: 'Anbieterkonfiguration',
        description:
          'Schreibgeschützt. Bearbeiten Sie zum Ändern config.yml und starten Sie die Anwendung neu.',
        name: 'Instanzname',
        type: 'Typ',
        status: 'Status',
        enabled: 'Aktiviert',
        source: 'Quelle',
        accounts: 'Verbundene Konten',
        settings: 'Einstellungen',
        capabilities: 'Funktionen',
        sentCopyServer: 'Vom Mailserver gespeichert',
        sentCopyClient: 'Von der Anwendung in {{folder}} gespeichert',
        noPushTopic:
          'Nicht festgelegt; neue E-Mails werden im Synchronisierungsintervall abgerufen',
        quotaPerUser: '{{count}} Einheiten pro Benutzer und Minute',
        quotaPerProject: '{{count}} Einheiten pro Projekt und Minute',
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
        title: 'Anbieter hinzufügen oder ändern',
        description:
          'Anbieter und Laufzeitkonfiguration werden nur in config.yml gepflegt und gelten nach einem Neustart der Anwendung.',
        configYml: 'config.yml',
        environment: 'Umgebungsvariablen',
        prompt: 'Prompt für einen Entwicklungs-Agenten',
        'imap-smtp': {
          step1:
            'Ermitteln Sie Adressen, Ports und Verschlüsselung der IMAP- und SMTP-Server Ihres Maildienstes.',
          step2:
            'Fügen Sie wie unten gezeigt eine Instanz unter mail.providers in config.yml hinzu und starten Sie die Anwendung neu.',
          step3:
            'Mitglieder verbinden sich unter Persönliche Einstellungen › E-Mail-Konten mit ihrer eigenen Adresse und ihrem Passwort; hier wird kein gemeinsames Secret gespeichert.',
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
        noMatches: 'Keine Konten entsprechen diesen Filtern.',
        empty: 'Noch hat kein Mitglied ein Konto verbunden.',
        note: 'Administratoren können Konten von Mitgliedern weder autorisieren noch entfernen. Ein Mitglied verbindet sein Konto unter Persönliche Einstellungen › E-Mail-Konten selbst neu.',
      },
      logs: {
        accountFilter: 'Konto: {{address}}',
        removeAccountFilter: 'Kontofilter entfernen',
        asOf: 'Stand {{time}}; bleibt beim Blättern gleich',
        empty: 'Keine Einträge in diesem Zeitraum.',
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
      },
      runtime: {
        groups: {
          sync: 'Synchronisierung und Protokolle',
          oauth: 'OAuth und Weiterleitungen',
          push: 'Echtzeit-Push und Auftragswarteschlange',
        },
        automaticSyncInterval: 'Automatisches Synchronisierungsintervall',
        automaticSyncIntervalEffect:
          'Wie oft Konten ohne Push-Benachrichtigungen auf neue E-Mails geprüft werden.',
        syncBatchSize: 'Nachrichten pro Synchronisierungsstapel',
        syncBatchSizeEffect:
          'Größere Stapel schließen die erste Synchronisierung schneller ab, erreichen aber leichter die Ratenlimits des Anbieters.',
        logRetention: 'Protokollaufbewahrung',
        logRetentionEffect:
          'Abgeschlossene Synchronisierungen und Sendevorgänge, die älter sind, werden automatisch gelöscht.',
        oauthCallbackUrl: 'OAuth-Weiterleitungs-URL',
        oauthCallbackUrlEffect:
          'In der Entwicklerkonsole von Google oder Microsoft registrieren.',
        oauthReturnUrl: 'Seite nach der Autorisierung',
        oauthReturnUrlEffect:
          'Wohin man nach dem Verbinden eines OAuth-Kontos zurückkehrt.',
        pushWebhook: 'Push-Webhook',
        pushWebhookEffect:
          'Ohne ihn werden auch Gmail und Microsoft 365 im Synchronisierungsintervall abgerufen.',
        pushSecret: 'Push-Secret',
        pushSecretEffect:
          'Das gemeinsame Secret zur Prüfung von Push-Anfragen; sein Wert wird nie angezeigt.',
        jobs: 'Hintergrundaufträge',
        jobsEffect:
          'Bereitstellungen mit mehreren Instanzen benötigen eine gemeinsame Warteschlange.',
        credentialVault: 'Speicherort der Zugangsdaten',
        credentialVaultEffect:
          'Wo OAuth-Tokens und Passwörter verbundener Konten gespeichert werden.',
        minutes: '{{count}} Minuten',
        days: '{{count}} Tage',
        keepForever: 'Unbegrenzt aufbewahrt',
        notConfigured: 'Nicht konfiguriert',
        jobsDefault: 'Folgt jobs.default',
        vaultBuiltin: 'Integriert, in der Anwendungsdatenbank',
        vaultApplication: 'Von der Anwendung registriert',
        readOnly:
          'Schreibgeschützt: Diese Einstellungen stammen aus config.yml und MAIL_*-Umgebungsvariablen und gelten nach einem Neustart.',
      },
    },
  },
};

export default pagesDeDE;
