import type { ConfigClientResource } from './en-US.js';

const deDE: ConfigClientResource = {
  access: {
    section: 'System',
    settings: { application: 'Anwendungskonfiguration' },
    actions: { read: 'Anzeigen', update: 'Ändern' },
  },
  common: { close: 'Schließen', loading: 'Wird geladen' },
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
  groups: {
    all: 'Alle Einstellungen',
    general: 'Grundlagen und Darstellung',
    apiLogging: 'API und Protokollierung',
    authMessages: 'Konten und Nachrichten',
    cluster: 'Cluster und Nebenläufigkeit',
    other: 'Sonstiges',
    bootstrap: 'Startinfrastruktur',
    descriptions: {
      general: 'Öffentliche Adresse, Standardsprache, Branding und Navigation',
      apiLogging: 'Anfragelimits, Zeitüberschreitungen und Protokollstufen',
      authMessages:
        'Anmeldemethoden, Sitzungen, Absender und Benachrichtigungskanäle',
      cluster:
        'Job-Backends, Sperren und Konfigurationssynchronisierung zwischen Instanzen',
      other: 'Einstellungen anderer Plugins, nach Pfad angezeigt',
      bootstrap:
        'Beim Start geladen; ändern Sie sie in config.yml oder über Umgebungsvariablen',
      bootstrapCollapsed:
        'Datenbank, Schlüssel, Ports und andere beim Start geladene Einstellungen; zum Anzeigen klicken',
    },
    count_one: '{{count}} Eintrag',
    count_other: '{{count}} Einträge',
    bootstrapReadOnly: 'Schreibgeschützt',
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
  catalog: {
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
