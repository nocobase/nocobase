import type { ConfigClientResource } from './en-US.js';

const deDE: ConfigClientResource = {
  access: {
    section: 'System',
    settings: { application: 'Anwendungskonfiguration' },
    actions: { read: 'Anzeigen', update: 'Ändern' },
  },
  common: { close: 'Schließen', loading: 'Wird geladen' },
  workspace: {
    toolbar: 'Einstellungen suchen und filtern',
    entryDiscard:
      'Ihre Eingaben in diesem Formular sind nicht gespeichert und gehen verloren.',
    summary:
      'Laufzeiteinstellungen verwalten, die Herkunft jedes Werts sehen und Instanzen synchron halten.',
    help: 'Wie Werte kombiniert werden',
    toggle: 'Abschnittsliste ein- oder ausblenden',
    title: 'Abschnitte',
    description:
      'Wählen Sie einen Konfigurationsabschnitt, um seine Einstellungen anzuzeigen.',
    categories: 'Kategorien',
    collapseAll: 'Alle einklappen',
    expandAll: 'Alle ausklappen',
    status: 'Nach Status filtern',
    clearSearch: 'Suche löschen',
    results:
      'Abschnitte mit Treffern: {{count}}. Wählen Sie links einen aus, um dorthin zu scrollen; die Filter bleiben erhalten.',
    copy: 'Befehl kopieren',
    copied: 'Befehl kopiert',
    copyFailed: 'Der Befehl konnte nicht kopiert werden',
    inherited: 'Nicht gesetzt · verwendet {{value}}',
    notSet: 'Nicht gesetzt',
    changesOpen: 'Änderungen anzeigen',
    changesTitle: 'Ungespeicherte Änderungen',
    jump: 'Zur Einstellung',
    undo: 'Diese Änderung rückgängig machen',
    leaveTitle: 'Ungespeicherte Änderungen verwerfen?',
    leaveDescription:
      'Noch nicht gespeicherte Änderungen an Einstellungen gehen verloren.',
    stay: 'Weiter bearbeiten',
    discard: 'Verwerfen und verlassen',
    entriesNote:
      'Einträge werden in ihrem eigenen Dialog geprüft und gespeichert, getrennt von der Speicherleiste.',
    sync: 'Synchronisierung',
    heartbeat: 'Heartbeat',
    nodesTitle: 'Instanzen',
    nodesDescription:
      'Die Store-Revision jeder Instanz, was auf einen Neustart wartet, und die Fingerabdrücke ihrer Datei- und Umgebungsebene.',
    readWrite: 'Online änderbar',
    readOnly: 'Schreibgeschützt',
    pendingBadge: 'Wartet auf Neustart',
    unsavedBadge: 'Ungespeicherte Änderungen: {{count}}',
    hitsBadge: 'Treffer: {{count}}',
  },
  nav: {
    title: 'Anwendungskonfiguration',
    description:
      'Laufzeiteinstellungen, Herkunft jedes Werts und Instanz-Synchronisierung',
  },
  page: {
    title: 'Anwendungskonfiguration',
    precedence:
      'Werte werden in dieser Reihenfolge kombiniert: Umgebungsvariablen > Online-Änderungen (store) > Konfigurationsdatei (config.yml) > integrierte Standardwerte. Geheimnisse werden nie angezeigt.',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'Aktualisieren fehlgeschlagen. Die angezeigte Konfiguration wurde früher geladen.',
    refresh: 'Aktualisieren',
    loadFailed: 'Die Konfiguration konnte nicht geladen werden.',
    retry: 'Erneut versuchen',
    tabs: { items: 'Einstellungen', nodes: 'Instanz-Synchronisierung' },
    single: 'einzeln',
    pending: {
      title_one:
        '{{count}} Einstellung ist gespeichert und wird nach einem Neustart wirksam',
      title_other:
        '{{count}} Einstellungen sind gespeichert und werden nach einem Neustart wirksam',
      all: ' (einschließlich Einstellungen, die einen Neustart aller Instanzen erfordern)',
      paths: 'Ausstehend: {{paths}}',
      showOnly: 'Nur diese anzeigen',
      restart: 'Neu starten zum Übernehmen',
    },
    noStore: {
      title:
        'Schreibgeschützt: Der Laufzeit-Konfigurationsspeicher ist deaktiviert',
      description:
        'Um Einstellungen hier zu ändern und Instanzen synchron zu halten, setzen Sie config.store.type: database in config.yml oder APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'Sie können die Konfiguration anzeigen, aber nicht ändern',
      description:
        'Zum Ändern von Einstellungen und Neustarten von Instanzen ist die Berechtigung „Anwendungskonfiguration · Ändern“ erforderlich.',
    },
    storeErrors:
      'Einige gespeicherte Werte konnten nicht verwendet werden: {{paths}}',
  },
  filters: {
    search: 'Nach Name, Pfad, Beschreibung oder Umgebungsvariable suchen…',
    clear: 'Leeren',
    all: 'Alle',
    editable: 'Änderbar',
    customized: 'Angepasst',
    pendingRestart: 'Wartet auf Neustart',
    lockedByEnv: 'Umgebung',
    empty: 'Keine Einstellung entspricht diesen Filtern.',
    reset: 'Filter zurücksetzen',
  },
  item: {
    source: {
      store: 'Online geändert',
      deployment: '{{name}}',
      defaults: 'Standard',
      runtime: 'Laufzeit',
      env: 'Umgebung',
    },
    pendingRestart: 'Wartet auf Neustart',
    needsRestart: 'Neustart erforderlich',
    needsRestartAll: 'Neustart aller Instanzen erforderlich',
    encrypted: 'Verschlüsselt',
    unsaved: 'Nicht gespeichert',
    on: 'Ein',
    off: 'Aus',
    empty: '(leer)',
    secretPlaceholder:
      'Verschlüsselt gespeichert · leer lassen zum Beibehalten, eingeben zum Ersetzen',
    arrayPlaceholder: 'JSON-Array, z. B. ["a", "b"]',
    invalidArray: 'Geben Sie ein JSON-Array ein.',
    undo: 'Rückgängig',
    reset: 'Auf Standard zurücksetzen',
    clearSecret: 'Leeren',
    willReset: 'Wird auf {{value}} zurückgesetzt',
    builtIn: 'integrierter Standardwert',
    running: 'Aktiv',
    afterRestart: 'nach Neustart',
    shadowed:
      'Der gespeicherte Wert {{value}} wird durch {{variable}} überschrieben',
    defaultValue: 'Standard: {{value}} ({{source}})',
    shadowedRunning: 'Aktiv: {{value}} aus {{variable}}',
    stale: {
      title: 'Diese Änderung kann nicht mehr gespeichert werden:',
      missing: 'Die Einstellung ist nicht mehr aufgeführt.',
      action: 'Die Einstellung akzeptiert diese Änderung nicht mehr.',
      secret: 'Ob die Einstellung geheim ist, hat sich geändert.',
      type: 'Der Typ der Einstellung hat sich geändert.',
      permission: 'Sie können Einstellungen nicht mehr ändern.',
      undo: 'Ungültige Änderung rückgängig machen',
    },
    secretNote: 'Verschlüsselt gespeichert und nie angezeigt',
    details: 'Herkunft und CLI',
    hideDetails: 'Ausblenden',
    readonly: {
      bootstrap: 'Beim Start geladen',
      shadowedByEnv: 'Durch eine Umgebungsvariable gesetzt',
      shadowedByEnvNamed: 'Durch {{variable}} gesetzt',
      locked: 'Durch das Deployment gesperrt',
      noPermission: 'Nur anzeigen',
      storeDisabled: 'Speicher deaktiviert',
      notWritable: 'Online nicht änderbar',
      variantKey: 'Wählt eine Variante',
      unknownPath: 'Online nicht änderbar',
      default: 'Schreibgeschützt',
    },
    provenance: {
      path: 'Pfad',
      apply: 'Wirksam',
      base: 'Wert ohne Speicher',
      variable: 'Umgebungsvariable',
      none: 'Keine',
      cli: 'Entsprechender CLI-Befehl',
      applyValues: {
        live: 'live (sofort wirksam)',
        restart: 'restart (nach Neustart dieser Instanz)',
        'restart-all': 'restart-all (nach Neustart aller Instanzen)',
      },
    },
  },
  draft: {
    count_one: '{{count}} ungespeicherte Änderung',
    count_other: '{{count}} ungespeicherte Änderungen',
    note: 'Änderungen werden mit einem Probelauf geprüft, bevor sie gemeinsam gespeichert werden.',
    stale:
      'Machen Sie die Änderungen an Einstellungen rückgängig, die nicht mehr wie zuvor angeboten werden: {{paths}}',
    discard: 'Verwerfen',
    discardStale: 'Ungültige Änderungen rückgängig machen',
    review: 'Prüfen und speichern ({{count}})',
    checking: 'Wird geprüft…',
  },
  save: {
    title: 'Änderungen überprüfen',
    description:
      'Basierend auf Speicherrevision #{{revision}}; {{count}} Änderung(en) werden gespeichert.',
    effect: {
      now: 'Alles wird sofort wirksam; kein Neustart erforderlich.',
      restart:
        'Einige Änderungen werden nach dem Neustart der Instanzen wirksam.',
      restartAll:
        'Einige Änderungen werden erst nach dem Neustart aller Instanzen wirksam.',
      shadowed:
        'Eine Umgebungsvariable überschreibt einige Änderungen, daher bleibt der aktive Wert bestehen.',
    },
    verdict: {
      now: 'Sofort',
      restart: 'Nach Neustart',
      restartAll: 'Nach Neustart aller Instanzen',
      shadowed: 'Durch Umgebung überschrieben',
    },
    set: 'Ändern',
    unset: 'Zurücksetzen',
    secretChanged: 'neues Geheimnis',
    audit:
      'Das Audit-Protokoll erfasst die Pfade, die Revision und wer gespeichert hat, nie geheime Werte.',
    stale:
      'Die Änderungen oder die Store-Revision haben sich nach der Prüfung geändert. Vor dem Speichern erneut prüfen.',
    blocked:
      'Einige Änderungen können so nicht mehr gespeichert werden. Gehen Sie zurück und machen Sie zuerst die ungültigen Änderungen rückgängig.',
    recheck: 'Erneut prüfen',
    back: 'Zurück zur Bearbeitung',
    confirm: 'Speichern',
    saving: 'Wird gespeichert…',
    savedNow:
      'Revision #{{revision}} gespeichert; die Änderungen sind wirksam.',
    savedRestart:
      'Revision #{{revision}} gespeichert; einige Änderungen werden nach einem Neustart wirksam.',
    savedShadowed:
      'Revision #{{revision}} gespeichert; eine Umgebungsvariable behält den aktiven Wert bei.',
    unchanged: 'Nichts wurde geändert.',
    conflict:
      'Jemand anderes hat die Konfiguration zuerst gespeichert (jetzt Revision #{{revision}}). Aktualisieren Sie, um diese Änderungen zu sehen; Ihre ungespeicherten Änderungen bleiben erhalten.',
    conflictRefresh: 'Aktualisieren',
    invalid: 'Die Änderungen wurden abgelehnt:',
    failed: 'Die Änderungen konnten nicht gespeichert werden.',
  },
  restart: {
    title: 'Instanzen neu starten, um ausstehende Einstellungen zu übernehmen',
    description:
      'Fordert das Deployment auf, die Anwendungsinstanzen neu zu starten.',
    remote: 'Den Wert nach dem Neustart kennen nur die anderen Instanzen.',
    allWarning:
      'Dieser Neustart übernimmt eine Einstellung, die einen Neustart aller Instanzen erfordert, daher starten alle Instanzen neu.',
    nothing: 'Keine Einstellung wartet auf einen Neustart.',
    scope: 'Welche Instanzen',
    scopes: {
      auto: 'Automatisch (empfohlen)',
      autoDescription:
        'Alle Instanzen gleichzeitig, wenn eine Einstellung es erfordert, sonst nacheinander.',
      rolling: 'Nacheinander (rollierend)',
      rollingDescription:
        'Startet die Instanzen nacheinander neu, damit die Anwendung verfügbar bleibt.',
      all: 'Alle gleichzeitig',
      allDescription:
        'Startet alle Instanzen gemeinsam neu, für Einstellungen, die alle Instanzen teilen müssen.',
    },
    cancel: 'Abbrechen',
    confirm: 'Neu starten',
    restarting: 'Wird angefordert…',
    requested: 'Neustart angefordert ({{scope}}).',
    unavailable:
      'Dieses Deployment kann Instanzen nicht von hier aus neu starten.',
    unavailableHint:
      'Starten Sie jede Anwendungsinstanz manuell neu, zum Beispiel über Ihren Prozessmanager.',
    notNeeded: 'Keine Einstellung wartet auf einen Neustart.',
    failed: 'Der Neustart konnte nicht angefordert werden.',
  },
  nodes: {
    online: 'Online-Instanzen',
    applied: 'Auf dem neuesten Speicherstand',
    pending: 'Wartet auf Neustart',
    notifier: 'Benachrichtigung',
    shared: 'gemeinsam',
    local: 'nur dieser Prozess',
    unknown: 'unbekannt',
    restart: 'Wartende Instanzen neu starten',
    unavailableTitle: 'Kein Instanz-Synchronisierungsstatus in diesem Modus',
    unavailable:
      'Der Instanzstatus erfordert einen Konfigurationsspeicher, der Instanzen verfolgt, z. B. APP_CONFIG_STORE=database. Jede Einstellung wird hier aus der config.yml und der Umgebung dieser Instanz aufgelöst.',
    loadFailed: 'Der Instanzstatus konnte nicht geladen werden.',
    warnings: {
      localNotifier:
        'Instanzen werden nicht sofort über Änderungen benachrichtigt',
      diverged:
        'Instanzen laufen mit unterschiedlichen Deployment-Einstellungen',
      deploymentDiverged:
        'Einige Instanzen lesen eine andere config.yml oder Deployment-Schicht. Prüfen Sie die Dateien, mit denen jede Instanz bereitgestellt wird.',
      envDiverged:
        'Einige Instanzen laufen mit unterschiedlichen Umgebungsvariablen. Prüfen Sie die Umgebung jeder Instanz.',
    },
    columns: {
      node: 'Instanz',
      state: 'Synchronisierungsstatus',
      revision: 'Speicherrevision',
      pending: 'Wartet auf Neustart',
      layers: 'Deployment / Umgebung',
      times: 'Letzte Synchronisierung / Heartbeat',
    },
    state: {
      synced: 'Synchronisiert',
      lagging: 'Im Rückstand',
      pending: 'Wartet auf Neustart',
      error_one: 'Ladefehler',
      error_other: 'Ladefehler ({{count}})',
      offline: 'Offline',
    },
    none: 'Keine',
  },
  categories: {
    app: 'App und Erscheinungsbild',
    business: 'Geschäft und Integrationen',
    security: 'Konten und Sicherheit',
    runtime: 'API und Cluster',
    extensions: 'Erweiterungen',
    bootstrap: 'Startinfrastruktur',
  },
  sections: {
    client: {
      title: 'Oberfläche und Erscheinungsbild',
      description: 'Marke, Logos, Farbschema, Design und Navigationslayout',
    },
    app: {
      title: 'Anwendung',
      description: 'Öffentlicher Ursprung, Basispfad und Anwendungskennung',
    },
    i18n: {
      title: 'Sprachen',
      description: 'Die Standardsprache der Oberfläche für neue Besucher',
    },
    spa: {
      title: 'Single-Page-App',
      description: 'Von wo die Browser-Anwendung ausgeliefert wird',
    },
    mail: {
      title: 'Postfächer',
      description:
        'Mailanbieter für persönliche und Team-Postfächer sowie Mail-Synchronisierung',
    },
    drive: {
      title: 'Dateispeicher',
      description: 'Speicherdatenträger und Standarddatenträger für Uploads',
    },
    mailers: {
      title: 'System-Absender',
      description:
        'Absender für Passwortzurücksetzungen, Einladungen und andere Systemmails',
    },
    notification: {
      title: 'Benachrichtigungskanäle',
      description: 'E-Mail-, SMS- und Webhook-Kanäle für Benachrichtigungen',
    },
    agents: {
      title: 'KI-Agenten',
      description: 'Agentenläufe, Unterhaltungen und Runner',
    },
    push: {
      title: 'Browser-Push',
      description: 'Kontakt und Schlüssel für Browser-Push-Benachrichtigungen',
    },
    auth: {
      title: 'Authentifizierung',
      description: 'Anmeldemethoden, Registrierung und Passwortzurücksetzung',
    },
    session: {
      title: 'Sitzungen',
      description: 'Sitzungsspeicher, Lebensdauer und Cookies',
    },
    users: {
      title: 'Benutzer',
      description: 'Der erste Administrator und Benutzervorgaben',
    },
    authorization: {
      title: 'Berechtigungen',
      description: 'Vorgaben für Rollen und Zugriffskontrolle',
    },
    sso: {
      title: 'Single Sign-on',
      description: 'Der Identitätsanbieter für verbundene Anwendungen',
    },
    platform: {
      title: 'Plattform-Anmeldung',
      description: 'Anmeldung über die Hauptanwendung',
    },
    api: {
      title: 'API und Limits',
      description: 'Body-Größe, Zeitlimits und Anfragelimits von /api',
    },
    logging: {
      title: 'Protokollierung',
      description: 'Log-Level, Dateien und Konsolenausgabe',
    },
    audit: {
      title: 'Audit-Log',
      description: 'Welche Ereignisse aufgezeichnet werden',
    },
    jobs: {
      title: 'Hintergrundjobs',
      description: 'Job-Backends und das Standard-Backend',
    },
    caching: {
      title: 'Cache',
      description: 'Cache-Anbieter und der Standardanbieter',
    },
    concurrency: {
      title: 'Sperren',
      description: 'Sperr-Backends; der Standard lässt sich online umschalten',
    },
    queue: {
      title: 'Warteschlangen',
      description: 'Warteschlangen-Backends und das Standard-Backend',
    },
    messageBroker: {
      title: 'Message Broker',
      description: 'Backends, über die Instanzen Nachrichten austauschen',
    },
    scheduler: {
      title: 'Planer',
      description: 'Geplante Aufgaben und ihr Job-Backend',
    },
    realtime: {
      title: 'Echtzeit',
      description: 'Echtzeitverbindungen zum Browser',
    },
    backup: {
      title: 'Sicherung',
      description: 'Speicher, Verbindungen und Werkzeuge der Sicherung',
    },
    database: {
      title: 'Datenbank',
      description: 'Datenbankverbindungen, beim Start geladen',
    },
    server: { title: 'Server', description: 'Host, Port und Startausgabe' },
    secrets: {
      title: 'Geheimnisschlüssel',
      description: 'Hauptschlüssel für verschlüsselte Werte',
    },
    config: {
      title: 'Konfigurationsspeicher',
      description:
        'Wo Online-Änderungen gespeichert werden und wie Instanzen synchronisieren',
    },
    snowflake: {
      title: 'ID-Erzeugung',
      description: 'Snowflake-Worker und Epoche',
    },
  },
  entryGroups: {
    mailProviders: 'Mailanbieter',
    notificationChannels: 'Kanäle',
    driveDisks: 'Datenträger',
    sessionStores: 'Sitzungsspeicher',
    concurrencyBackends: 'Sperr-Backends',
    jobsBackends: 'Job-Backends',
    queueBackends: 'Warteschlangen-Backends',
    messageBrokerBackends: 'Broker-Backends',
    cachingProviders: 'Cache-Anbieter',
    databaseConnections: 'Verbindungen',
  },
  variants: { email: 'E-Mail', sms: 'SMS', fs: 'Lokaler Datenträger' },
  sectionNav: {
    label: 'Konfigurationsbereiche',
    all: 'Alle Bereiche',
    sections: 'Bereiche: {{count}}',
    select: 'Bereich',
    unsaved: 'Ungespeicherte Änderungen',
    status: {
      editable: 'Enthält änderbare Einstellungen',
      pending: 'Wartet auf Neustart',
      readOnly: 'Schreibgeschützt',
    },
  },
  clientPanel: {
    shorthand:
      'In config.yml ist {{path}} als einzelner Wert festgelegt; Sie sehen ihn in der Liste unten und ändern ihn in config.yml.',
    preview: {
      label: 'Live-Vorschau',
      unsaved: 'Enthält ungespeicherte Änderungen',
      settings: 'Systemeinstellungen',
      inHeader: 'Einstellungen',
    },
    brand: {
      title: 'Marke',
      appTitle: 'Anwendungstitel',
      favicon: 'Browser-Tab-Symbol',
      imagePlaceholder: '/logo.svg oder https://…',
      watermark: 'Marken-Wasserzeichen anzeigen',
      watermarkDescription:
        'Eine blasse Markengrafik hinter dem oberen Rand jeder Seite. Ohne Einstellung erscheint sie, solange die Anwendung kein eigenes Logo hat.',
      logos: {
        light: 'Logo (heller Modus)',
        dark: 'Logo (dunkler Modus)',
        mark: 'Logozeichen (heller Modus)',
        markDark: 'Logozeichen (dunkler Modus)',
      },
    },
    appearance: {
      title: 'Farbschema und Design',
      scheme: 'Farbschema',
      schemes: {
        system: {
          title: 'Wie das System',
          description: 'Hell oder dunkel je nach Gerät',
        },
        light: {
          title: 'Hell',
          description: 'Helle Seiten mit hohem Kontrast',
        },
        dark: {
          title: 'Dunkel',
          description: 'Gedämpfte Seiten mit weniger Blendung',
        },
      },
      theme: 'Design',
      themes: {
        default: {
          title: 'Standard',
          description: 'Normale Abstände',
        },
        compact: {
          title: 'Kompakt',
          description: 'Engere Abstände, mehr auf dem Bildschirm',
        },
      },
    },
    layout: {
      title: 'Navigation und Layout',
      sidebar: 'Seitenleistenstil',
      sidebars: {
        sidebar: {
          title: 'Am Rand',
          description: 'Die klassische Seitenleiste neben der Seite',
        },
        floating: {
          title: 'Schwebend',
          description: 'Eine schwebende Karte mit runden Ecken',
        },
        inset: {
          title: 'Eingesetzt',
          description: 'Die Seite als erhöhte Karte neben der Seitenleiste',
        },
      },
      entry: 'Zugang zu den Systemeinstellungen',
      entries: {
        sidebar: {
          title: 'Seitenleiste unten links',
          description: 'Unter der Navigation in der Seitenleiste',
        },
        header: {
          title: 'Kopfzeile, neben dem Avatar',
          description:
            'Eine Einstellungsschaltfläche in der Kopfzeile neben dem Avatar',
        },
        none: {
          title: 'Ausgeblendet',
          description: 'Nur über die Adresse erreichbar',
        },
      },
      footer: 'Fußzeile der Seitenleiste',
      footerDescription:
        'Titel, Untertitel und Link unten in der Seitenleiste; ohne Titel erscheint die Standardfußzeile.',
      footerTitle: 'Titel',
      footerSubtitle: 'Untertitel',
      footerHref: 'Link',
    },
    more: 'Weitere Einstellungen',
  },
  panel: {
    open: '{{section}} öffnen',
    editable: 'Online änderbar',
    readOnly: 'Schreibgeschützt',
    empty: 'Dieser Bereich hat keine Einstellungen.',
  },
  entries: {
    count: 'Einträge: {{count}}',
    add: 'Hinzufügen',
    readOnly: 'Schreibgeschützt',
    readOnlyFile: 'Schreibgeschützt · config.yml',
    empty: 'Keine Einträge.',
    emptyWritable:
      'Noch keine Einträge. Fügen Sie einen hinzu, um ihn zu nutzen.',
    noReferences:
      'Noch keine {{group}}. Fügen Sie zuerst in ihrem Abschnitt einen Eintrag hinzu und wählen Sie ihn dann hier aus.',
    currentDefault: 'Aktueller Standard',
    protected: 'Integriert, geschützt',
    removing: 'Nach Neustart entfernt',
    removingNote:
      'Dieser Eintrag wurde aus dem Speicher entfernt und verschwindet nach dem Neustart der Instanzen.',
    view: 'Anzeigen',
    edit: 'Bearbeiten',
    remove: 'Löschen',
    restore: 'Auf Standard zurücksetzen',
    unknownVariant: 'Unbekannter Typ',
    missing: 'Dieser Eintrag ist nicht mehr aufgeführt.',
    locks: {
      unknownVariant: {
        title: 'Dieser Typ ist hier nicht bearbeitbar',
        description:
          'Der Typ dieses Eintrags stammt aus einem Plugin oder aus config.yml, daher kann er hier nur angezeigt werden.',
      },
      protected: {
        title: 'Integriert und geschützt',
        description:
          'Die Anwendung ist auf diesen Eintrag angewiesen, daher kann er online weder geändert noch gelöscht werden.',
      },
      notWritable: {
        title: 'In config.yml verwaltet',
        description:
          'Diese Einträge gehören zur Bereitstellung. Ändern Sie sie in config.yml oder Umgebungsvariablen und starten Sie neu.',
      },
      bootstrap: {
        title: 'Beim Start geladen',
        description:
          'Die Anwendung liest sie vor dem Konfigurationsspeicher. Ändern Sie sie in config.yml oder Umgebungsvariablen und starten Sie neu.',
      },
      locked: {
        title: 'Von der Bereitstellung gesperrt',
        description:
          'Die Bereitstellung sperrt diese Gruppe, daher kann sie online nicht geändert werden.',
      },
      noPermission: {
        title: 'Nur Ansicht',
        description:
          'Zum Ändern von Einträgen ist die Berechtigung „Anwendungskonfiguration · Ändern“ nötig.',
      },
      storeDisabled: {
        title: 'Der Konfigurationsspeicher ist aus',
        description:
          'Schalten Sie den Speicher mit config.store.type: database ein, um Einträge online zu ändern.',
      },
    },
    conflict:
      'Jemand anderes hat die Konfiguration zuerst gespeichert. Schließen Sie diesen Dialog, aktualisieren Sie und versuchen Sie es erneut.',
    removeTitle: '{{name}} löschen',
    restoreTitle: '{{name}} auf Standard zurücksetzen',
    removeNote:
      'Der Eintrag wird aus dem Speicher gelöscht und verschwindet nach dem Neustart der Instanzen.',
    restoreNote:
      'Die Online-Änderungen werden entfernt; nach einem Neustart verwendet der Eintrag wieder seinen Wert aus {{source}}.',
    addTitle: 'Zu {{group}} hinzufügen',
    editTitle: '{{name}} bearbeiten',
    writesTo:
      'Nach einem Probelauf als ein Eintrag unter {{path}} gespeichert.',
    sealed: {
      title: 'Geheimnisschlüssel sind nicht gesetzt',
      description:
        'Dieser Typ speichert Geheimnisse, die secrets.keys in config.yml (oder SECRETS_KEYS) benötigen. Typen und Einstellungen ohne neues Geheimnis lassen sich weiterhin speichern.',
    },
    variant: 'Typ',
    replaceNote: 'Ein Typwechsel ersetzt den ganzen Eintrag.',
    advanced: 'Erweiterte Optionen ({{count}})',
    dryRunNote:
      'Mit einem Probelauf geprüft und dann in Speicherrevision #{{revision}} gespeichert.',
    save: 'Prüfen und speichern',
    name: 'Name',
    nameHint:
      'Buchstaben, Ziffern, - und _, beginnend mit einem Buchstaben. Der Name kann später nicht geändert werden.',
    nameErrors: {
      required: 'Geben Sie einen Namen ein.',
      pattern:
        'Verwenden Sie Buchstaben, Ziffern, - und _, beginnend mit einem Buchstaben.',
      reserved: 'Dieser Name ist reserviert.',
      exists: 'Ein Eintrag mit diesem Namen existiert bereits.',
    },
    errors: {
      required: 'Erforderlich.',
      number: 'Geben Sie eine Zahl ein.',
      json: 'Geben Sie gültiges JSON ein.',
      sealed:
        'Kann erst gespeichert werden, wenn Geheimnisschlüssel gesetzt sind.',
    },
    secretKeep: 'Verschlüsselt gespeichert · leer lassen zum Beibehalten',
    shadowed:
      'Aktiv ist der Wert von {{variable}}. Beim Speichern bleibt der hier angezeigte Wert erhalten.',
    mapPlaceholder: 'JSON-Objekt, etwa {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: 'Standardabsender',
      description: 'Der Absender von Systemmails, wenn keiner angegeben ist.',
    },
    driveDefault: {
      title: 'Standarddatenträger',
      description: 'Der Datenträger, auf dem neue Uploads gespeichert werden.',
    },
    publicOrigin: {
      title: 'Öffentlicher Ursprung',
      description:
        'Die Adresse, unter der Benutzer die Anwendung erreichen; wird für OAuth-Callbacks, Einladungen und geteilte Links verwendet.',
    },
    defaultLocale: {
      title: 'Standardsprache',
      description:
        'Die Sprache, die verwendet wird, wenn der Browser keine gespeicherte Einstellung hat.',
    },
    appTitle: {
      title: 'Anwendungsname',
      description: 'Wird im Browser-Tab und auf der Anmeldeseite angezeigt.',
    },
    defaultColorScheme: {
      title: 'Standard-Farbschema',
      description:
        'Farbschema, das verwendet wird, bevor ein Benutzer eines auswählt.',
    },
    defaultTheme: {
      title: 'Standard-Design',
      description:
        'Design-Voreinstellung, die verwendet wird, bevor ein Benutzer eine auswählt.',
    },
    appLogoLight: {
      title: 'Logo (Heller Modus)',
      description:
        'Vollständiges Seitenleisten-Logo im hellen Modus: Pfad ab Root (/assets/...), HTTP(S)-URL oder Inline-Bild.',
    },
    appLogoDark: {
      title: 'Logo (Dunkler Modus)',
      description:
        'Vollständiges Seitenleisten-Logo im dunklen Modus; fällt auf das helle Logo zurück, wenn nicht gesetzt.',
    },
    appLogoMark: {
      title: 'Logo-Symbol (Heller Modus)',
      description:
        'Quadratisches Symbol für eingeklappte Seitenleiste, Anmeldeseite und geteilte Links.',
    },
    appLogoMarkDark: {
      title: 'Logo-Symbol (Dunkler Modus)',
      description:
        'Quadratisches Symbol im dunklen Modus; fällt auf das helle Symbol, dunkle Logo oder helle Logo zurück.',
    },
    appFavicon: {
      title: 'Browser-Tab-Symbol',
      description:
        'Pfad ab Root (/assets/...), HTTP(S)-URL oder Inline-Bild für das Browser-Tab-Symbol.',
    },
    appWatermark: {
      title: 'Hintergrund-Wasserzeichen',
      description:
        'Zeigt das NocoBase-Muster hinter dem Inhalt; standardmäßig aus, sobald ein eigenes Logo gesetzt ist.',
    },
    systemSettingsEntry: {
      title: 'Zugang zu den Systemeinstellungen',
      description:
        'Wo die Systemeinstellungen geöffnet werden: in der Seitenleiste, in der Kopfzeile oder nirgends.',
    },
    personalSettingsOpenMode: {
      title: 'Öffnungsmodus der persönlichen Einstellungen',
      description:
        'Persönliche Einstellungen aus dem Kontomenü als Seite oder als Dialog öffnen.',
    },
    sidebarFooterTitle: {
      title: 'Titel der Seitenleisten-Fußzeile',
      description:
        'Eigene Überschrift am unteren Rand der Seitenleiste anstelle des NocoBase-Slogans.',
    },
    sidebarFooterSubtitle: {
      title: 'Untertitel der Seitenleisten-Fußzeile',
      description:
        'Zweite Zeile unter dem eigenen Fußzeilentitel; erfordert einen Titel.',
    },
    sidebarFooterHref: {
      title: 'Link der Seitenleisten-Fußzeile',
      description:
        'HTTP(S)-URL, die über den eigenen Fußzeilentitel geöffnet wird; erfordert einen Titel.',
    },
    settingsMenuStyle: {
      title: 'Stil des Einstellungsmenüs',
      description: 'Wie die Einstellungsmenüs ihre Kategorien gruppieren.',
    },
    sidebarVariant: {
      title: 'Seitenleistenstil',
      description: 'Am Rand, als schwebende Karte oder eingerückt.',
    },
    apiBodyLimit: {
      title: 'API-Body-Limit',
      description: 'Der größte Anfrage-Body, den eine /api-Route akzeptiert.',
    },
    apiTimeout: {
      title: 'API-Zeitüberschreitung',
      description:
        'Wie lange eine Nicht-Streaming-Anfrage dauern darf, bevor sie mit 503 antwortet.',
    },
    apiRateLimitMax: {
      title: 'Ratenlimit pro Client',
      description:
        'Erlaubte Anfragen von einer Client-Adresse pro Zeitfenster.',
    },
    loggingLevel: {
      title: 'Protokollstufe',
      description:
        'Die niedrigste Stufe, die protokolliert wird; Änderungen gelten ohne Neustart.',
    },
    loggingPretty: {
      title: 'Lesbare Konsolenprotokolle',
      description: 'Menschenlesbare Terminalausgabe statt JSON.',
    },
    auditEnabled: {
      title: 'Audit-Protokoll',
      description: 'Ob Audit-Ereignisse aufgezeichnet werden.',
    },
    emailAndPassword: {
      title: 'Anmeldung mit E-Mail und Passwort',
      description:
        'Mitglieder können sich mit Benutzername oder E-Mail und einem Passwort anmelden.',
    },
    passwordReset: {
      title: 'Passwort-Zurücksetzung per Self-Service',
      description:
        'Erfordert den öffentlichen Ursprung und einen E-Mail-Absender.',
    },
    concurrencyDefault: {
      title: 'Nebenläufigkeits-Backend',
      description:
        'Das Sperr-Backend, das die Anwendung standardmäßig verwendet.',
    },
    jobsDefault: {
      title: 'Job-Backend',
      description:
        'Wo geplante und Hintergrund-Jobs laufen; mehrere Instanzen benötigen redis.',
    },
    queueDefault: {
      title: 'Warteschlangen-Backend',
      description:
        'Die Warteschlange, die Hintergrundarbeit standardmäßig verwendet.',
    },
    configPollInterval: {
      title: 'Abfrageintervall der Konfiguration (ms)',
      description:
        'Wie oft jede Instanz den Speicher prüft, wenn eine Benachrichtigung sie nicht erreicht.',
    },
    serverPort: {
      title: 'Server-Port',
      description: 'Der Port, auf dem der HTTP-Server lauscht.',
    },
    databaseDialect: {
      title: 'Dialekt der Hauptdatenbank',
      description: 'Der Datenbanktyp der Hauptverbindung.',
    },
  },
};

export default deDE;
