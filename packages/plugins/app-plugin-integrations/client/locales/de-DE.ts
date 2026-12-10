import type { IntegrationsResource } from './en-US.js';

const deDE: IntegrationsResource = {
  navigation: {
    integrations: 'Integrationen',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Weitere',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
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
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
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
    configured: 'Configured',
    notEnabled: 'Not enabled',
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
    saved: 'Saved.',
    savedConnected: 'Gespeichert und verbunden.',
    savedTestFailed:
      'Gespeichert, aber der Verbindungstest ist fehlgeschlagen.',
    savedCapabilitiesMissing:
      'Gespeichert und verbunden, aber einigen Funktionen fehlen Berechtigungen.',
    saveBeforeTest: 'Ungespeicherte Änderungen. Zum Testen zuerst speichern.',
    saveFailed: 'Die Verbindung konnte nicht gespeichert werden.',
    enabledSaved: 'Aktiviert.',
    disabledSaved: 'Deaktiviert.',
    enableFailed: 'Sie konnte nicht aktiviert werden.',
    disableFailed: 'Sie konnte nicht deaktiviert werden.',
    forbidden: 'Sie dürfen Verbindungen nicht ändern.',
    invalidSettings: 'Einige Einstellungen sind ungültig.',
    secretsNotConfigured:
      'Auf dem Server sind keine geheimen Schlüssel konfiguriert (SECRETS_KEYS), daher können keine Zugangsdaten gespeichert werden.',
    secretUnavailable:
      'Die gespeicherten Zugangsdaten lassen sich mit den konfigurierten Schlüsseln nicht öffnen. Geben Sie sie erneut ein.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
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
    mail: 'Mail',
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
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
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
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: '{{name}} trennen?',
    description:
      'Gespeicherte Zugangsdaten, Läufe und der Webhook-Eingang werden entfernt, die Plattform gilt wieder als nicht verbunden. Dies kann nicht rückgängig gemacht werden.',
    done: 'Getrennt.',
    failed: 'Die Verbindung konnte nicht getrennt werden.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default deDE;
