import type { IntegrationsResource } from './en-US.js';

const deDE: IntegrationsResource = {
  navigation: {
    integrations: 'Integrationen',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Verbindungen',
    connectionsDescription:
      'Zugangsdaten, Status und Läufe jeder Verbindung zu einer externen Plattform',
    connectionDetail: 'Verbindung',
    connectIntegration: 'Plattform verbinden',
  },
  page: {
    connectHint: 'Zugangsdaten eintragen, um diese Plattform zu verbinden.',
    title: 'Verbindungen',
    description:
      'Jede Verbindung zu einer externen Plattform: ob sie funktioniert, der letzte Fehler und was sie ausgeführt hat.',
    loading: 'Verbindungen werden geladen…',
    loadFailed: 'Die Verbindungen konnten nicht geladen werden.',
    empty:
      'Noch keine Plattformen zum Verbinden. Sobald ein Plattform-Plugin wie Slack oder GitHub in der Anwendung registriert ist, erscheint es hier.',
    otherGroup: 'Weitere',
    purposeSeparator: ' · ',
    integrationMissing: 'Plattform-Plugin nicht registriert',
  },
  actions: {
    connect: 'Verbinden',
    retry: 'Erneut versuchen',
    testConnection: 'Verbindung testen',
    runs: 'Läufe',
    delete: 'Trennen',
    cancel: 'Abbrechen',
    close: 'Schließen',
    manage: 'Verwalten',
    view: 'Ansehen',
    saveConnection: 'Verbindung speichern',
  },
  columns: {
    name: 'Name',
    account: 'Konto',
    integration: 'Plattform',
    state: 'Status',
    lastError: 'Letzter Fehler',
    checkedAt: 'Zuletzt geprüft',
    actions: 'Aktionen',
  },
  state: {
    notConnected: 'Nicht verbunden',
    disabled: 'Deaktiviert',
    ok: 'Verbunden',
    error: 'Fehler',
    off: 'Nicht geprüft',
    unchecked: 'Nicht geprüft',
    failures: '{{count}}-mal in Folge fehlgeschlagen',
    pausedUntil: 'Pausiert bis {{time}}',
  },
  test: {
    succeeded: 'Die Verbindung funktioniert.',
    failed: 'Der Verbindungstest ist fehlgeschlagen.',
    skipped:
      'Ein anderer Lauf ist im Gange; versuchen Sie es gleich noch einmal.',
    capabilitiesMissing:
      'Verbunden, aber einigen Funktionen fehlen Berechtigungen.',
  },
  form: {
    setupSteps: 'Einrichtungsschritte',
    integration: 'Plattform',
    enabled: 'Aktiviert',
    noForm:
      'Das Plugin dieser Plattform stellt hier kein Einstellungsformular bereit, daher lassen sich nur die Aktivierung ändern.',
    saved: 'Verbindung gespeichert.',
    savedConnected: 'Gespeichert und verbunden.',
    savedTestFailed:
      'Gespeichert, aber der Verbindungstest ist fehlgeschlagen.',
    savedCapabilitiesMissing:
      'Gespeichert und verbunden, aber einigen Funktionen fehlen Berechtigungen.',
    saveBeforeTest: 'Ungespeicherte Änderungen. Zum Testen zuerst speichern.',
    saveFailed: 'Die Verbindung konnte nicht gespeichert werden.',
    forbidden: 'Sie dürfen Verbindungen nicht ändern.',
    invalidSettings: 'Einige Einstellungen sind ungültig.',
    secretsNotConfigured:
      'Auf dem Server sind keine geheimen Schlüssel konfiguriert (SECRETS_KEYS), daher können keine Zugangsdaten gespeichert werden.',
    secretUnavailable:
      'Die gespeicherten Zugangsdaten lassen sich mit den konfigurierten Schlüsseln nicht öffnen. Geben Sie sie erneut ein.',
  },
  secret: {
    cleared: 'Wird entfernt',
    keepPlaceholder: 'Gespeichert. Leer lassen, um ihn zu behalten.',
    clear: 'Entfernen',
    undoClear: 'Behalten',
    required: 'Pflichtfeld.',
    generate: 'Generieren',
    generated:
      'Vor dem Speichern kopieren und auf der Plattform eintragen: Nach dem Speichern wird er nie wieder angezeigt.',
  },
  runs: {
    title: 'Läufe von {{name}}',
    description:
      'Die letzten Synchronisierungen und Abrufe, 30 Tage lang aufbewahrt.',
    loadFailed: 'Die Läufe konnten nicht geladen werden.',
    empty: 'Noch nichts ausgeführt.',
    total: '{{total}} Läufe',
    pageOf: 'Seite {{page}} von {{pageCount}}',
    previousPage: 'Vorherige Seite',
    nextPage: 'Nächste Seite',
    kind: 'Art',
    state: 'Status',
    startedAt: 'Gestartet',
    detail: 'Ergebnis',
    states: {
      running: 'Läuft',
      succeeded: 'Erfolgreich',
      failed: 'Fehlgeschlagen',
      skipped: 'Übersprungen',
    },
    kinds: {
      test: 'Test',
      sync: 'Synchronisierung',
      pull: 'Abruf',
      templates: 'Vorlagen',
      gateway: 'Dauerverbindung',
    },
    counts: {
      read: 'Verknüpfungen gelesen: {{value}}',
      lost: 'Verknüpfungen verloren: {{value}}, werden nicht mehr verfolgt',
      templates: 'Vorlagen: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Chat',
    issues: 'Issues',
    pullRequests: 'Pull Requests',
    code: 'Code',
    notifications: 'Benachrichtigungen',
  },
  capabilities: {
    title: 'Funktionen',
    ok: 'Berechtigungen vorhanden',
    missing: 'Fehlende Berechtigungen: {{permissions}}',
    missingUnnamed: 'Den Zugangsdaten fehlt eine benötigte Berechtigung.',
    unverified: 'Nicht überprüfbar',
    none: 'Nichts ist eingeschaltet.',
    missingTag: 'Berechtigungen fehlen',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Verbindung',
    failures: 'Fehlschläge in Folge',
    tabFailures_one: '{{count}} fehlgeschlagen',
    tabFailures_other: '{{count}} fehlgeschlagen',
    pausedUntil: 'Pausiert bis',
    runs: 'Läufe',
    notFound: 'Diese Verbindung gibt es nicht mehr.',
    unknownIntegration: 'Für diese Plattform ist kein Plugin aktiviert.',
  },
  copyField: {
    copy: 'Kopieren',
    copied: 'Kopiert.',
    open: 'Öffnen',
  },
  webhook: {
    title: 'Webhook',
    addressLater:
      'Die Adresse erscheint, sobald die Verbindung gespeichert ist.',
    description:
      'Hierhin sendet die Plattform ihre Ereignisse. Jedes signierte Ereignis wird gespeichert und einige Sekunden später verarbeitet, mit Wiederholungen.',
    loadFailed: 'Der Webhook konnte nicht geladen werden.',
    address: 'Webhook-Adresse',
    lastReceivedAt: 'Zuletzt empfangen',
    never: 'Noch nie',
    pending: 'Wartend',
    failed: 'Fehlgeschlagen',
    lastError: 'Letzter Fehler',
  },
  delete: {
    title: '{{name}} trennen?',
    description:
      'Gespeicherte Zugangsdaten, Läufe und der Webhook-Eingang werden entfernt, die Plattform gilt wieder als nicht verbunden. Dies kann nicht rückgängig gemacht werden.',
    done: 'Getrennt.',
    failed: 'Die Verbindung konnte nicht getrennt werden.',
  },
};

export default deDE;
