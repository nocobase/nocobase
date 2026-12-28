import type { SchedulerResource } from './en-US.js';

const deDE: SchedulerResource = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  authorization: { title: 'Zeitpläne', read: 'Lesen', manage: 'Verwalten' },
  nav: { automation: 'Automatisierung', schedules: 'Zeitpläne' },
  page: {
    title: 'Zeitpläne',
    description:
      'Fachliche Aufgaben und Systemwartungsaufgaben, die bei @nocobase/jobs registriert sind, beobachten und steuern.',
    loadFailed: 'Die Zeitpläne konnten nicht geladen werden',
    loading: 'Wird geladen…',
    retry: 'Erneut versuchen',
    reset: 'Zurücksetzen',
    refresh: 'Aktualisieren',
    filters: 'Filter',
    newTask: 'Neue Aufgabe (Phase 2)',
    newTaskHint:
      'Aufgaben auf dieser Seite anzulegen, folgt in einer späteren Version.',
    close: 'Schließen',
    done: 'Fertig',
    copied: 'Kopiert',
    loadMore: 'Mehr laden',
    none: '—',
    tabs: { tasks: 'Aufgaben', runs: 'Ausführungen', config: 'Konfiguration' },
  },
  visibility: { business: 'Fachlich', system: 'Systemwartung' },
  scheduleStatus: {
    active: 'Aktiv',
    paused: 'Pausiert',
    inactive: 'Aus dem Code entfernt',
  },
  tasks: {
    attention: {
      title_one:
        '{{count}} Aufgabe ist bei ihrer letzten Ausführung fehlgeschlagen:',
      title_other:
        '{{count}} Aufgaben sind bei ihrer letzten Ausführung fehlgeschlagen:',
      first: '{{title}} ({{reason}})',
      open: 'Details ansehen und erneut ausführen',
    },
    kpi: {
      all: 'Alle Aufgaben',
      allSub: 'Fachlich {{business}} · System {{system}}',
      enabled: 'Aktiv',
      enabledSub: 'Pausiert {{paused}}',
      attention: 'Prüfen',
      attentionSub: 'Letzte Ausführung fehlgeschlagen',
      healthy: 'Alles läuft einwandfrei',
      next: 'Als Nächstes',
      nextNone: 'Nichts geplant',
    },
    segments: {
      label: 'Aufgabentyp',
      all: 'Alle',
      business: 'Fachlich',
      system: 'Systemwartung',
    },
    state: {
      label: 'Status',
      all: 'Alle Status',
      enabled: 'Aktiv',
      paused: 'Pausiert',
      attention: 'Prüfen',
      inactive: 'Aus dem Code entfernt',
    },
    search: 'Nach Name, Scope oder Job suchen',
    columns: {
      task: 'Aufgabe und Bereich',
      rule: 'Regel',
      next: 'Nächste Ausführung',
      last: 'Letzte Ausführung',
      actions: 'Aktionen',
    },
    noMatch: 'Keine Aufgabe entspricht diesen Filtern',
    neverRan: 'Noch nie ausgeführt',
    readOnly: {
      active: 'Schreibgeschützt · Aktiv',
      paused: 'Schreibgeschützt · Pausiert',
      inactive: 'Aus dem Code entfernt',
    },
    readOnlyHint:
      'Ihr Code erlaubt nicht, sie auf dieser Seite zu pausieren oder auszuführen.',
    note: 'Aufgaben sind schreibgeschützt, sofern ihr Code nicht `pausable` oder `manualTrigger` setzt. Interne Hintergrundjobs, die alle paar Sekunden laufen, werden nicht aufgeführt.',
  },
  empty: {
    title: 'Noch keine geplanten Aufgaben',
    description:
      'Aufgaben erscheinen hier, wenn ein Plugin oder die Anwendung sie mit `scheduleExecutor.addJob()` aus `@nocobase/jobs` registriert und `meta.visibility` setzt. Starten Sie die Anwendung danach neu.',
  },
  actions: {
    cancel: 'Abbrechen',
    enable: '„{{title}}“ fortsetzen',
    disable: '„{{title}}“ pausieren',
    paused: '„{{title}}“ pausiert.',
    resumed: '„{{title}}“ fortgesetzt.',
    toggleFailed: 'Die Aufgabe konnte nicht geändert werden.',
    pause: {
      title: '„{{title}}“ pausieren?',
      description:
        'Sie läuft nicht mehr nach Zeitplan, bis jemand sie fortsetzt. Eine laufende Ausführung wird nicht abgebrochen. Die Pause bleibt über Neustarts und erneute Bereitstellungen hinweg bestehen.',
      confirm: 'Pausieren',
    },
    run: {
      label: 'Jetzt ausführen',
      aria: '„{{title}}“ jetzt ausführen',
      title: 'Diese Aufgabe jetzt ausführen?',
      description:
        'Führt „{{title}}“ ({{scope}} · {{jobName}}) jetzt einmal aus. Die Ausführung wird als manuell erfasst und protokolliert; der Zeitplan ändert sich nicht.',
      confirm: 'Jetzt ausführen',
      started: 'Ausführung von „{{title}}“ gestartet.',
      failed: 'Die Aufgabe konnte nicht ausgeführt werden.',
    },
    retry: {
      label: 'Wiederholen',
      again: 'Erneut ausführen',
      title: 'Diese Aufgabe erneut ausführen?',
      description:
        'Startet eine neue manuelle Ausführung von „{{title}}“. Die fehlgeschlagene Ausführung bleibt unverändert im Verlauf.',
      confirm: 'Erneut ausführen',
      started: 'Neue Ausführung von „{{title}}“ gestartet.',
      failed: 'Die Ausführung konnte nicht wiederholt werden.',
    },
    errors: {
      alreadyRunning:
        'Die Aufgabe läuft noch und erlaubt keine überlappenden Ausführungen; versuchen Sie es nach ihrem Ende erneut.',
      operationDisabled: 'Der Code der Aufgabe erlaubt diese Aktion nicht.',
      notRetryable:
        'Nur eine fehlgeschlagene oder unterbrochene Ausführung kann wiederholt werden.',
      inactive: 'Die Aufgabe wird nicht mehr vom Code registriert.',
      unavailable:
        'Der Ausführer der Aufgabe ist auf dieser Instanz gerade nicht verfügbar.',
    },
  },
  detail: {
    back: 'Zurück zu den Aufgaben',
    notFound: 'Diese Aufgabe konnte nicht geladen werden',
    readOnly: 'Schreibgeschützt',
    running: 'Läuft gerade',
    inactive:
      'Ihr Code registriert diese Aufgabe nicht mehr, daher läuft sie nicht. Ihr Verlauf bleibt erhalten.',
    facts: 'Regel und Ausführungsinformationen',
    syncedFromCode: 'Beim Start aus dem Code synchronisiert',
    scope: 'Scope / Jobname',
    rule: 'Regel',
    timezone: 'Zeitzone',
    backend: 'Backend',
    policy: 'Was diese Seite darf',
    policyReadOnly:
      'Schreibgeschützt (nicht pausierbar, nicht manuell ausführbar)',
    pausable: 'Pausierbar',
    notPausable: 'Nicht pausierbar',
    manual: 'Manuell ausführbar',
    notManual: 'Nicht manuell ausführbar',
    overlap: 'Wenn die vorige Ausführung noch läuft',
    overlaps: {
      skip: 'Diese Ausführung überspringen',
      allow: 'Trotzdem ausführen',
    },
    totals: 'Ausführungen / erfolgreich',
    totalsValue: '{{runs}} / {{succeeded}}',
    upcoming: 'Nächste 3 geplante Ausführungen',
    noUpcoming:
      'Nichts geplant: Die Aufgabe ist pausiert oder wird nicht mehr vom Code registriert.',
    runs: 'Ausführungen dieser Aufgabe',
    runsHint:
      'Öffnen Sie eine Ausführung, um Zeitleiste und geschwärzte Zusammenfassung zu sehen.',
  },
  runs: {
    task: 'Aufgabe',
    status: 'Status',
    trigger: 'Auslöser',
    range: 'Zeitraum',
    allTasks: 'Alle Aufgaben',
    allStatuses: 'Alle Status',
    allTriggers: 'Alle Auslöser',
    ranges: {
      day: 'Letzte 24 Stunden',
      week: 'Letzte 7 Tage',
      month: 'Letzte 30 Tage',
      quarter: 'Letzte 90 Tage',
      all: 'Gesamter Zeitraum',
    },
    columns: {
      time: 'Geplante Zeit',
      task: 'Aufgabe',
      trigger: 'Auslöser',
      status: 'Status',
      duration: 'Dauer',
      summary: 'Zusammenfassung / Grund',
      actions: 'Aktionen',
    },
    details: 'Details',
    detailsOf: 'Details der Ausführung von {{title}} um {{time}}',
    noRuns: 'Keine Ausführung entspricht diesen Filtern',
    kept_one: 'Der Verlauf wird {{count}} Tag aufbewahrt',
    kept_other: 'Der Verlauf wird {{count}} Tage aufbewahrt',
    loadFailed: 'Die Ausführungen konnten nicht geladen werden',
    empty: 'Noch keine Ausführungen',
    emptyHint: 'Jede Ausführung erscheint hier mit ihrem Ergebnis.',
    emptyInRange: 'Keine Ausführungen in diesem Zeitraum',
    emptyInRangeHint:
      'Wählen Sie einen längeren Zeitraum, um ältere Ausführungen zu sehen.',
  },
  trigger: {
    scheduled: 'Geplant',
    manual: 'Manuell',
    manualBy: 'Manuell · Benutzer {{user}}',
  },
  status: {
    pending: 'In Warteschlange',
    running: 'Läuft',
    succeeded: 'Erfolgreich',
    failed: 'Fehlgeschlagen',
    skipped: 'Übersprungen',
    interrupted: 'Unterbrochen',
    waiting: 'Wartet auf das Ergebnis',
    cancelled: 'Abgebrochen',
    timed_out: 'Zeitüberschreitung',
    triggered: 'Ausgelöst (älterer Eintrag)',
  },
  errors: {
    SCHEDULE_ACCESS_REQUIRED:
      'Sie sind nicht berechtigt, Zeitpläne anzuzeigen.',
    SCHEDULE_MANAGE_REQUIRED:
      'Sie sind nicht berechtigt, Zeitpläne zu verwalten.',
    SCHEDULE_NOT_FOUND: 'Die Aufgabe wurde nicht gefunden.',
    OCCURRENCE_NOT_FOUND: 'Die Ausführung wurde nicht gefunden.',
    SCHEDULER_CONFIG_READ_ONLY:
      'Die Einstellungen dieser Anwendung können im laufenden Betrieb nicht geändert werden.',
  },
  reason: {
    paused: 'Übersprungen: Die Aufgabe war pausiert',
    overlap: 'Übersprungen: Die vorige Ausführung lief noch',
    'lease-expired':
      'Unterbrochen: Ihre Instanz reagierte nicht mehr und eine andere hat übernommen',
    interrupted: 'Unterbrochen: Die Anwendung wurde beendet',
    'handler-not-registered': 'Keine Instanz hatte den Code dieser Aufgabe',
    'execute-failed': 'Die Aufgabe ist fehlgeschlagen; siehe Serverprotokoll',
    'never-started': 'Keine Instanz hat diese Ausführung übernommen',
  },
  run: {
    timeline: 'Zeitleiste',
    planned: 'Geplant',
    started: 'Gestartet',
    end: {
      succeeded: 'Erfolgreich',
      failed: 'Fehlgeschlagen',
      skipped: 'Übersprungen',
      interrupted: 'Unterbrochen',
      unfinished: 'Noch nicht beendet',
      finished: 'Beendet',
    },
    notYet: 'Läuft noch',
    duration: 'Dauerte {{duration}}',
    reason: 'Grund (geschwärzt)',
    summary: 'Rückgabe der Aufgabe (geschwärzt)',
    noSummary: 'Keine Rückgabe',
    copyJson: 'JSON kopieren',
    executions_one: '{{count}}-mal zugestellt.',
    executions_other:
      '{{count}}-mal zugestellt: Eine Instanz hat sie übernommen oder wiederholt.',
  },
  config: {
    backend: {
      title: 'Planungs-Backend (@nocobase/jobs)',
      reachable: 'Gemeinsames Backend · erreichbar',
      unreachable: 'Gemeinsames Backend · nicht erreichbar',
      unverified: 'Gemeinsames Backend · nicht geprüft',
      single: 'Nur eine Instanz',
      configuration: 'Jobs-Konfiguration',
      builtIn: 'memory (integrierter Standard)',
      adapter: 'Adapter',
      multiInstance: 'Mehrere Instanzen',
      supported:
        'Unterstützt (gemeinsame Warteschlange, jede Ausführung auf einer Instanz)',
      unsupported: 'Nicht unterstützt (Speicher eines Prozesses)',
      stateDirectory: 'Zustandsverzeichnis',
      connection: 'Verbindung',
      namespace: 'Namensraum',
      concurrency: 'Parallelität / Versuche',
      clusterNote:
        'Regeln und manuelle Ausführungen werden von allen Instanzen geteilt, und jede Ausführung findet auf einer davon statt.',
      memoryNote:
        'Der memory-Modus eignet sich für Entwicklung und Bereitstellungen mit einer Instanz. Für mehrere Instanzen installieren Sie `@nocobase/app-plugin-jobs-redis` und wechseln das Backend in `config.yml`:',
    },
    queues: {
      title: 'Zustand der Warteschlangen',
      empty: 'Auf dieser Instanz ist keine Job-Warteschlange aktiv.',
      noCounts: 'Dieses Backend meldet keine Zahlen.',
      unreachable:
        'Diese Instanz konnte die Job-Warteschlangen gerade nicht lesen; siehe Server-Log.',
      waiting: 'Wartend {{count}}',
      active: 'Aktiv {{count}}',
      delayed: 'Verzögert {{count}}',
      failed: 'Fehlgeschlagen {{count}}',
    },
    retention: {
      title: 'Aufbewahrung des Ausführungsverlaufs',
      description:
        'Festgelegt durch `scheduler.retentionDays` und `scheduler.maxOccurrencesPerSchedule`. Die integrierte Systemaufgabe „Ausführungsverlauf der Zeitpläne bereinigen“ löscht ältere Ausführungen täglich.',
      label: 'Ausführungen aufbewahren für',
      days_one: '{{count}} Tag',
      days_other: '{{count}} Tage',
      custom: 'Tage',
      maxLabel: 'Höchstens aufbewahrte Ausführungen pro Aufgabe',
      maxHint:
        '100–50.000; fehlgeschlagene Ausführungen im Aufbewahrungszeitraum werden bevorzugt behalten.',
      invalid:
        'Geben Sie ganze Zahlen ein: 1 bis 3.650 Tage und 100 bis 50.000 Ausführungen pro Aufgabe.',
      save: 'Speichern',
      saved: 'Aufbewahrung gespeichert.',
      saveFailed: 'Die Aufbewahrung konnte nicht gespeichert werden.',
      conflict:
        'Jemand anderes hat die Konfiguration zuerst geändert; sie wurde neu geladen. Versuchen Sie es erneut.',
      shadowed:
        'Gespeichert, aber eine Umgebungsvariable legt den verwendeten Wert weiterhin fest.',
      restore: 'Standardwerte wiederherstellen',
      restored: 'Aufbewahrung auf die Werte der Bereitstellung zurückgesetzt.',
      source: 'Quelle: {{source}}',
    },
    sources: {
      default: 'Standard',
      config: 'config.yml',
      environment: 'Umgebungsvariable',
      environmentNamed: 'Umgebungsvariable {{env}}',
      store: 'Auf dieser Seite gespeichert',
      code: 'Code',
    },
    readonly: {
      permission: 'Zum Ändern benötigen Sie die Berechtigung „Verwalten“.',
      storeDisabled:
        'Diese Anwendung speichert zur Laufzeit keine Einstellungen; ändern Sie sie in config.yml.',
      locked: 'Die Bereitstellung sperrt diese Einstellung.',
      shadowedByEnv: 'Eine Umgebungsvariable legt sie fest.',
      notWritable:
        'Die Konfiguration der Anwendung erlaubt dieser Seite keine Änderung; legen Sie sie in config.yml fest.',
    },
    safety: {
      title: 'Sichere Standardwerte und automatische Synchronisierung',
      declare:
        'Aufgaben werden im Code mit `scheduleExecutor.addJob()` aus `@nocobase/jobs` deklariert; `meta.visibility` fügt sie dieser Seite hinzu.',
      readOnly:
        '**Standardmäßig schreibgeschützt** (`pausable: false`, `manualTrigger: false`): Nur eine Aufgabe, deren Code es erlaubt, zeigt einen Schalter oder „Jetzt ausführen“, und nur Administratoren mit „Verwalten“.',
      sync: 'Jeder Start synchronisiert hinzugefügte, geänderte und entfernte Aufgaben und räumt ihre Regeln auf. Es muss kein Befehl ausgeführt werden.',
      idempotent:
        'Eine Aufgabe mit Nebenwirkungen außerhalb der Anwendung sollte idempotent sein: In seltenen Fällen kann eine Ausführung zweimal stattfinden.',
      autoPrune:
        'archiviert Aufgaben von Plugins, die nicht mehr geladen werden: {{value}} ({{source}}).',
      on: 'an',
      off: 'aus',
    },
  },
  every: {
    milliseconds_one: 'Intervall: {{count}} ms',
    milliseconds_other: 'Alle {{count}} Millisekunden',
    seconds_one: 'Jede Sekunde',
    seconds_other: 'Alle {{count}} Sekunden',
    minutes_one: 'Jede Minute',
    minutes_other: 'Alle {{count}} Minuten',
    hours_one: 'Jede Stunde',
    hours_other: 'Alle {{count}} Stunden',
    days_one: 'Jeden Tag',
    days_other: 'Alle {{count}} Tage',
  },
  cron: {
    everyMinute: 'Jede Minute',
    everyMinutes: 'Alle {{count}} Minuten',
    everyHour: 'Stündlich zur Minute {{minute}}',
    everyHours: 'Alle {{count}} Stunden',
    daily: 'Täglich um {{time}}',
    weekdays: 'Montags bis freitags um {{time}}',
    weekly: 'Jeden {{day}} um {{time}}',
    monthly: 'Am {{day}}. jeden Monats um {{time}}',
  },
};

export default deDE;
