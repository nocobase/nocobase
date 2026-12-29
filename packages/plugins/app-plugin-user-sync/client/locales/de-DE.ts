import type { UserSyncClientLocale } from './en-US.js';

const deDE: UserSyncClientLocale = {
  title: 'Benutzersynchronisierung',
  description:
    'Benutzer und Abteilungen aus externen Verzeichnissen synchronisieren.',
  permission: {
    title: 'Benutzersynchronisierung',
    manage: 'Benutzersynchronisierung verwalten',
    manageDescription:
      'Kann Konten erstellen und verknüpfen und alle Abteilungen ändern.',
  },
  sources: {
    add: 'Quelle hinzufügen',
    list: 'Synchronisierungsquellen',
    total: 'Gesamt: {{count}}',
    columns: {
      name: 'Quelle',
      type: 'Quellentyp',
      mode: 'Verbindungsart',
      scope: 'Umfang',
      result: 'Ergebnis',
      lastRun: 'Letzte Synchronisierung',
    },
    never: 'Noch nie synchronisiert',
    syncing: 'Wird synchronisiert',
    writing:
      'Diese Quelle wird gerade synchronisiert. Versuchen Sie es danach erneut.',
    moreOf: 'Aktionen für {{name}}',
    readOnly:
      'Diese Anwendung kann keine Einstellungen speichern. Quellen lassen sich hier nicht hinzufügen, bearbeiten oder löschen.',
    readOnlyShort: 'Diese Anwendung kann keine Einstellungen speichern.',
    emptyTitle: 'Noch keine Quellen',
    emptyDescription:
      'Fügen Sie eine Quelle hinzu, um deren Benutzer und Abteilungen zu synchronisieren.',
  },
  empty: {
    title: 'Keine Quelle verfügbar',
    description:
      'Aktivieren Sie zuerst ein Plugin mit Benutzersynchronisierung, zum Beispiel das LDAP-Plugin.',
    plugins: 'Zu den Plugins',
    docs: 'Dokumentation ansehen',
  },
  mode: {
    authenticator: 'Vorhandene Anmeldemethode verknüpfen',
    authenticatorHint:
      'Verwendet die Verbindungseinstellungen der Authentifizierung. Synchronisierte Benutzer können sich mit dieser Methode anmelden.',
    standalone: 'Eigenständig',
    standaloneHint:
      'Verwendet eigene Verbindungseinstellungen. Synchronisiert nur Benutzer und Abteilungen, ohne Anmeldemethode.',
    recommended: 'Empfohlen',
    linkedTo: 'Anmeldemethode - {{name}}',
  },
  scope: {
    both: 'Benutzer und Abteilungen',
    users: 'Nur Benutzer',
    departments: 'Nur Abteilungen',
  },
  result: {
    success: 'Erfolgreich',
    partial: 'Teilweise erfolgreich',
    failed: 'Fehlgeschlagen',
  },
  problem: {
    of: 'Probleme von {{name}}',
    pluginDisabled: 'Das Plugin dieser Quelle ist nicht aktiviert',
    authenticatorMissing: 'Die Anmeldemethode wurde entfernt',
    parentMissing:
      'Die übergeordnete Abteilung wurde gelöscht. Wählen Sie in den Einstellungen eine andere.',
    departmentPluginOff:
      'Das Abteilungs-Plugin ist nicht aktiviert. Sie können „Abteilungen synchronisieren“ in den Einstellungen ausschalten.',
    departmentPluginOffOnly: 'Das Abteilungs-Plugin ist nicht aktiviert',
  },
  form: {
    addTitle: 'Quelle hinzufügen',
    editTitle: 'Quelle bearbeiten',
    connection: 'Quelle und Verbindung',
    scope: 'Bereich',
    name: 'Name der Quelle',
    type: 'Quellentyp',
    typeFixed:
      'Der Quellentyp lässt sich nach dem Hinzufügen nicht mehr ändern.',
    mode: 'Verbindungsart',
    authenticator: 'Anmeldemethode',
    choose: 'Auswählen',
    chooseAuthenticator: 'Anmeldemethode auswählen',
    disabledOption: '{{label}} (deaktiviert)',
    manageAuthenticator: 'Verbindung in Authentifizierung verwalten',
    goToAuth: 'Zur Authentifizierung',
    noAuthenticator:
      'Keine Anmeldemethode verfügbar. Fügen Sie eine in der Authentifizierung hinzu und kehren Sie zurück.',
    identityLocked:
      'Es wurden bereits Daten geschrieben, daher lässt sich das nicht ändern.',
    secretKept: 'Bereits gesetzt. Leer lassen, um es beizubehalten.',
    secretDefault:
      'Die Anmeldemethode hat hierfür einen Wert, der nicht angezeigt werden kann. Geben Sie ihn hier ein.',
    onePerLine: 'Eine Angabe pro Zeile.',
    connectionFormFailed:
      'Das Verbindungsformular konnte nicht geladen werden.',
    users: 'Benutzer synchronisieren',
    linkByUsername: 'Nach Benutzername verknüpfen',
    linkByUsernameHint:
      'Verknüpft vorhandene Konten automatisch, wenn Benutzername und Name übereinstimmen. Sonst bestätigen Sie die Verknüpfung vor dem Synchronisieren.',
    linkByEmail: 'Nach E-Mail verknüpfen',
    linkByEmailHint:
      'Verknüpft vorhandene Konten automatisch, wenn E-Mail und Name übereinstimmen. Sonst bestätigen Sie die Verknüpfung vor dem Synchronisieren.',
    createAccounts: 'Konten für neue Benutzer erstellen',
    createAccountsHint:
      'Wenn ausgeschaltet, werden nur vorhandene Konten aktualisiert.',
    createAccountsLocked:
      'Bleibt an, solange beide Verknüpfungen ausgeschaltet sind.',
    departments: 'Abteilungen synchronisieren',
    departmentsUnavailable:
      'Abteilungen lassen sich nicht synchronisieren, da das Abteilungs-Plugin nicht aktiviert ist.',
    parent: 'Übergeordnete Abteilung',
    parentHint:
      'Ohne übergeordnete Abteilung stehen synchronisierte Abteilungen auf der obersten Ebene.',
    createDepartment: 'Abteilung erstellen',
    createDepartmentHint:
      'Wenn eingeschaltet, wird diese Abteilung bei der ersten Synchronisierung unter der übergeordneten erstellt und nimmt die Abteilungen der Quelle auf.',
    createDepartmentNeedsParent:
      'Wählen Sie zuerst eine übergeordnete Abteilung.',
    departmentName: 'Name der Abteilung',
    save: 'Speichern',
    saving: 'Wird gespeichert',
    saved: '„{{name}}“ gespeichert',
    added: '„{{name}}“ hinzugefügt',
    loadFailed: 'Die Einstellungen konnten nicht geladen werden.',
    pluginDisabled:
      'Das Plugin dieser Quelle ist nicht aktiviert, daher lassen sich die Einstellungen weder ansehen noch ändern. Nach dem Aktivieren gelten sie wieder.',
  },
  test: {
    action: 'Verbindung testen',
    running: 'Wird getestet',
    succeeded: 'Verbindung erfolgreich',
  },
  parent: {
    title: 'Übergeordnete Abteilung auswählen',
    choose: 'Übergeordnete Abteilung auswählen',
    clear: 'Übergeordnete Abteilung entfernen',
    missing: 'Gelöschte Abteilung',
    search: 'Abteilungen suchen',
    noMatch: 'Keine passenden Abteilungen',
    empty: 'Noch keine Abteilungen',
    failed: 'Abteilungen konnten nicht geladen werden.',
    expand: '{{name}} aufklappen',
    collapse: '{{name}} zuklappen',
    syncedBySource:
      'Wird von dieser Quelle synchronisiert und kann daher nicht übergeordnet sein.',
  },
  validation: {
    required: '„{{label}}“ ist erforderlich.',
    nothingToSync:
      'Schalten Sie „Benutzer synchronisieren“ oder „Abteilungen synchronisieren“ ein.',
  },
  delete: {
    title: '„{{name}}“ löschen?',
    description:
      'Nur Einstellungen und Verknüpfungen werden gelöscht. Synchronisierte Benutzer, Abteilungen und der Verlauf bleiben erhalten.',
    done: '„{{name}}“ gelöscht',
  },
  errors: {
    failed: 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
    denied: 'Sie dürfen die Benutzersynchronisierung nicht verwalten.',
    invalid:
      'Einige Einstellungen sind ungültig. Prüfen Sie sie und versuchen Sie es erneut.',
  },
  actions: {
    close: 'Schließen',
    done: 'Fertig',
  },
  common: {
    actions: 'Aktionen',
    cancel: 'Abbrechen',
    confirm: 'Bestätigen',
    delete: 'Löschen',
    discard: 'Verwerfen',
    discardConfirm: 'Ungespeicherte Änderungen verwerfen?',
    discardHint: 'Ungespeicherte Änderungen gehen verloren.',
    edit: 'Bearbeiten',
    loading: 'Wird geladen',
    refresh: 'Aktualisieren',
    view: 'Anzeigen',
  },
  dataTable: {
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}})',
    firstPage: 'Zur ersten Seite',
    hideColumn: 'Ausblenden',
    lastPage: 'Zur letzten Seite',
    nextPage: 'Zur nächsten Seite',
    pageOf: 'Seite {{page}} von {{pageCount}}',
    previousPage: 'Zur vorherigen Seite',
    rowsPerPage: 'Zeilen pro Seite',
    selectPage: 'Alle auf dieser Seite auswählen',
    selectedCount: '{{selected}} von {{total}} Zeile(n) ausgewählt.',
    sort: 'Sortieren',
    sortAscending: 'Aufst.',
    sortBy: 'Sortieren nach',
    sortDefault: 'Standardreihenfolge',
    sortDescending: 'Abst.',
  },
  listFeedback: {
    clear: 'Filter zurücksetzen',
    forbidden: 'Zugriff verweigert',
    unauthenticated: 'Sitzung abgelaufen',
    listChanged: 'Die Liste hat sich geändert. Versuchen Sie es erneut.',
    loading: 'Wird geladen',
    refreshFailed:
      'Aktualisierung fehlgeschlagen; frühere Daten werden angezeigt',
    retry: 'Erneut versuchen',
    retrying: 'Erneuter Versuch…',
    signIn: 'Anmelden',
  },
  pendingFeedback: {
    longWait: 'Das dauert länger als üblich. Sie können weiter warten.',
    working: 'Wird bearbeitet…',
  },
  routeOverlay: {
    close: 'Schließen',
  },
  status: {
    loading: 'Wird geladen',
    refreshing: 'Wird aktualisiert',
  },
};

export default deDE;
