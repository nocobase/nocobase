import type { UserSyncClientLocale } from './en-US.js';

const deDE: UserSyncClientLocale = {
  title: 'Benutzersynchronisierung',
  description:
    'Benutzer und Abteilungen aus externen Verzeichnissen synchronisieren.',
  tabs: {
    sources: 'Quellen',
    records: 'Verlauf',
  },
  permission: {
    title: 'Benutzersynchronisierung',
    manage: 'Benutzersynchronisierung verwalten',
    manageDescription:
      'Kann Konten erstellen und verknüpfen und alle Abteilungen ändern.',
  },
  sources: {
    add: 'Quelle hinzufügen',
    start: 'Synchronisierung starten',
    writingElsewhere:
      '„{{name}}“ wird gerade geschrieben. Sie können danach starten.',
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
    identityChanged:
      'Das Attribut der externen ID wurde geändert. Stellen Sie es wieder her oder fügen Sie eine Quelle mit einer neuen Anmeldemethode hinzu.',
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
    noAuthenticator: 'Keine Anmeldemethode verfügbar',
    addAuthenticatorOrStandalone:
      'Fügen Sie zuerst eine in der Authentifizierung hinzu oder wählen Sie „Eigenständig“.',
    addAuthenticator: 'Fügen Sie zuerst eine in der Authentifizierung hinzu.',
    usedBy: 'Wird von der Quelle „{{name}}“ verwendet',
    usedByAnother: 'Wird von einer anderen Quelle verwendet',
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
    saveOnly: 'Nur speichern',
    saveAndStart: 'Speichern und synchronisieren',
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
  ignored: {
    title: 'Immer ignoriert',
    hint: 'Werden bei jeder Synchronisierung dieser Quelle ohne Rückfrage übersprungen. Nach dem Wiederherstellen werden sie beim nächsten Mal erneut geprüft.',
    setBy: 'Festgelegt von',
    by: '{{name}}, {{time}}',
    restore: 'Wiederherstellen',
    restoreOne: '„{{name}}“ wiederherstellen',
    restored: '„{{name}}“ wiederhergestellt',
  },
  step: {
    label: 'Schritte der Synchronisierung',
    of: 'Schritt {{step}} von {{total}}',
    completed: 'Abgeschlossen',
    read: 'Daten lesen',
    users: 'Benutzer prüfen',
    usersNone: 'Benutzer prüfen (nichts zu prüfen)',
    preview: 'Änderungen ansehen',
    done: 'Fertig',
    departments: 'Abteilungen prüfen',
    departmentsNone: 'Abteilungen prüfen (nichts zu prüfen)',
  },
  sync: {
    title: 'Aktuelle Synchronisierung',
    description:
      'Quelle: {{name}} ({{type}}, {{scope}}). Bis zur Bestätigung wird nichts geändert.',
    descriptionConfirmed: 'Quelle: {{name}} ({{type}}, {{scope}}).',
    blocked: 'Die Synchronisierung kann nicht starten',
    reading: '„{{name}}“ wird gelesen',
    readHint:
      'Der nächste Schritt öffnet sich von selbst. Wenn Sie diese Seite verlassen, wird die Synchronisierung abgebrochen.',
    longRead: 'Es sind viele Daten. Lassen Sie diese Seite geöffnet.',
    disconnected:
      'Der Fortschritt konnte nicht geladen werden. Es wird erneut versucht.',
    readFailed: '„{{name}}“ konnte nicht gelesen werden',
    readFailedHint: 'Es wurde nichts geändert.',
    readStopped:
      'Das Lesen wurde beendet. Starten Sie die Synchronisierung erneut.',
    openSettings: 'Quelleneinstellungen öffnen',
    backToList: 'Zurück zur Benutzersynchronisierung',
    partialRead:
      'Einige Einträge konnten nicht gelesen werden, daher wird diesmal nicht nach fehlenden Einträgen gesucht',
    partialItems: 'Nicht gelesen: {{items}}',
    partialItemsMore: 'Nicht gelesen: {{items}} und weitere',
    next: 'Weiter',
    back: 'Zurück',
    confirm: 'Bestätigen und schreiben',
    confirmNoWrite: 'Bestätigen',
    submitting: 'Wird gesendet',
    configBusy:
      'Andere Einstellungen werden gerade gespeichert. Klicken Sie erneut auf „Bestätigen und schreiben“.',
    write: 'Änderungen schreiben',
    writeHint: 'Sie können diese Seite verlassen. Das Schreiben läuft weiter.',
    writing: 'Änderungen aus „{{name}}“ werden geschrieben',
    cancel: 'Synchronisierung abbrechen',
    continue: 'Synchronisierung fortsetzen',
    cancelTitle: 'Diese Synchronisierung abbrechen?',
    cancelDescription:
      'Es wurde nichts geändert. Ihre Auswahl wird nicht gespeichert.',
    cancelled: 'Synchronisierung abgebrochen. Es wurde nichts geändert.',
    superseded:
      '{{name}} hat eine neue Synchronisierung gestartet, daher ist diese nicht mehr gültig',
    supersededUnknown: 'Diese Synchronisierung ist nicht mehr gültig',
    sourceChanged:
      'Die Quelle wurde geändert, daher ist diese Synchronisierung nicht mehr gültig',
    sourceDeleted:
      'Die Quelle wurde gelöscht, daher ist diese Synchronisierung nicht mehr gültig',
    nothingChanged:
      'Es wurde nichts geändert. Starten Sie die Synchronisierung erneut.',
    interruptedTitle: 'Das Schreiben aus „{{name}}“ wurde unterbrochen',
    interruptedDescription:
      'Geschriebene Einträge: {{value}}. Sie bleiben erhalten und werden nicht doppelt erstellt. Starten Sie bei Bedarf eine neue Synchronisierung über die Quellenliste.',
    toastFinished: 'Synchronisierung von „{{name}}“ abgeschlossen',
    toastErrors: 'Synchronisierung von „{{name}}“ mit Fehlern abgeschlossen',
    toastPartial: 'Synchronisierung von „{{name}}“ teilweise erfolgreich',
    viewDetails: 'Details anzeigen',
  },
  review: {
    description:
      'Doppelte Benutzer: {{value}}. Wählen Sie jeweils eine Aktion. Standardmäßig werden sie diesmal ignoriert.',
    bulkHint:
      '„Gesammelt verknüpfen“ gilt nur für Konten mit derselben E-Mail-Adresse.',
    namesHint:
      'Prüfen Sie Benutzer mit abweichenden Namen vor dem gesammelten Verknüpfen.',
    source: 'Daten der Quelle',
    existing: 'Vorhandene Daten',
    reason: 'Grund',
    action: 'Aktion',
    noName: 'Kein Name in der Quelle',
    noNameReason:
      'Die Quelle enthält keinen Namen, der bestätigt, dass es dieselbe Person ist',
    nameDiffers:
      'Die Namen sind verschieden. Prüfen Sie, ob es dieselbe Person ist.',
    shared: 'Mehrere Benutzer der Quelle passen zu diesem Konto',
    disabled: 'Deaktiviert',
    match: {
      username: 'Gleicher Benutzername',
      email: 'Gleiche E-Mail-Adresse',
      both: 'Gleicher Benutzername und gleiche E-Mail-Adresse',
      split:
        'Benutzername und E-Mail-Adresse passen zu zwei verschiedenen Konten',
    },
    blocked: {
      deleted: 'Ein gelöschtes Konto kann nicht verknüpft werden',
      service: 'Ein Dienstkonto kann nicht verknüpft werden',
      unrestricted: 'Ein Systemadministratorkonto kann nicht verknüpft werden',
      linkedOther: 'Bereits mit einem anderen Benutzer dieser Quelle verknüpft',
    },
    filter: {
      label: 'Doppelte filtern',
      all: 'Alle Doppelten',
      manual: 'Einzelne Auswahl nötig',
      chosen: 'Aktion gewählt',
    },
    linkInBulk: 'Gesammelt verknüpfen',
    linkedInBulk: 'Zum Verknüpfen vorgemerkte Benutzer: {{value}}',
    ignoreAll: 'Alle immer ignorieren',
    ignoredAll: 'Als immer ignoriert vorgemerkte Benutzer: {{value}}',
  },
  departments: {
    description:
      'Abteilungen mit bereits vergebenem Namen: {{value}}. Wählen Sie jeweils eine Aktion. Standardmäßig werden sie diesmal ignoriert. Abteilungen unter einer ignorierten werden nicht synchronisiert, ihre Benutzer schon.',
    bulkHint:
      '„Alle umbenennen“ überspringt Abteilungen, die andere Quellen synchronisieren.',
    source: 'Abteilung in der Quelle',
    existing: 'Vorhandene Abteilung mit diesem Namen',
    hint: 'Graue Abteilungen haben keinen Konflikt. Sie zeigen nur, wo die anderen liegen.',
    syncedBy: 'Von „{{name}}“ synchronisiert',
    syncedBefore: 'Früher von dieser Quelle synchronisiert',
    renameInBulk: 'Alle umbenennen',
    renamedInBulk: 'Vorhandene Abteilungen mit neuem Namen: {{value}}',
    ignoredAll: 'Als immer ignoriert vorgemerkte Abteilungen: {{value}}',
    fate: {
      synced: 'Wird synchronisiert',
      once: 'Diesmal nicht synchronisiert',
      always: 'Nie synchronisiert',
    },
    newName: 'Neuer Name der vorhandenen Abteilung „{{name}}“',
    newNamePlaceholder: 'Neuer Name der vorhandenen Abteilung',
    problem: {
      empty: 'Geben Sie einen neuen Namen ein.',
      slash: 'Der Name darf kein „/“ enthalten.',
      long: 'Verwenden Sie höchstens 100 Zeichen.',
      same: 'Der Name muss sich von der Abteilung in der Quelle unterscheiden.',
      taken:
        'An dieser Stelle gibt es bereits eine Abteilung mit diesem Namen.',
    },
  },
  action: {
    of: 'Aktion für „{{name}}“',
    link: 'Mit vorhandenem Konto verknüpfen',
    linkBy: {
      username: 'Nach Benutzername verknüpfen',
      email: 'Nach E-Mail-Adresse verknüpfen',
      both: 'Nach Benutzername und E-Mail-Adresse verknüpfen',
    },
    linkTaken: 'Bereits für einen anderen Benutzer gewählt',
    linkDisabled:
      'Bleibt deaktiviert. Aktivieren Sie es, um die Anmeldung und Aktualisierung zu ermöglichen.',
    linkKept:
      'Name und E-Mail-Adresse werden weiterhin von „{{name}}“ aktualisiert',
    linkTakenOver:
      'Name und E-Mail-Adresse werden künftig von „{{name}}“ aktualisiert',
    create: 'Konto erstellen',
    createWithoutUsername:
      'Der Benutzername ist vergeben, daher erhält das neue Konto keinen',
    createWithoutEmail:
      'Die E-Mail-Adresse ist vergeben, daher erhält das neue Konto einen Platzhalter, der keine E-Mails empfangen kann',
    createWithoutBoth:
      'Benutzername und E-Mail-Adresse sind vergeben. Der Benutzername bleibt leer, die E-Mail-Adresse ist ein Platzhalter.',
    ignoreOnce: 'Diesmal ignorieren',
    ignoreOnceNote:
      'Wird jetzt nicht geschrieben. Die nächste Synchronisierung fragt erneut.',
    ignoreAlways: 'Immer ignorieren',
    ignoreAlwaysNote:
      'Spätere Synchronisierungen überspringen den Benutzer ohne Rückfrage',
    rename: 'Vorhandene umbenennen',
    renameNote:
      'Die Abteilung wird synchronisiert. Die vorhandene erhält einen neuen Namen und behält Mitglieder und Berechtigungen.',
    renameBlocked:
      'Von „{{name}}“ synchronisiert, daher nicht umbenennbar. Um beide zu behalten, legen Sie für eine der Quellen eine übergeordnete Abteilung fest.',
    departmentOnce:
      'Diese und die Abteilungen darunter werden diesmal nicht synchronisiert. Die nächste Synchronisierung fragt erneut.',
    departmentAlways:
      'Diese und die Abteilungen darunter werden auch künftig nicht synchronisiert',
    stayOnce:
      'Behält diesmal Namen und Position. Neue Abteilungen darunter werden nicht synchronisiert. Die nächste Synchronisierung fragt erneut.',
    stayAlways:
      'Behält immer Namen und Position. Neue Abteilungen darunter werden nicht synchronisiert.',
  },
  preview: {
    willWrite: 'Zu schreibende Einträge: {{value}} ({{summary}}).',
    willSkip: 'Nicht zu schreibende Einträge: {{value}} ({{summary}}).',
    onlyAlways:
      'Nichts zu schreiben. Bestätigen Sie, um „Immer ignorieren“ zu speichern.',
    nothing:
      'Nichts zu schreiben. Bestätigen Sie, um diese Synchronisierung abzuschließen.',
    outdated:
      'Die Vorschau wurde in einem anderen Tab aktualisiert. Prüfen Sie sie erneut.',
  },
  done: {
    finished: 'Synchronisierung abgeschlossen',
    withErrors:
      'Synchronisierung abgeschlossen. Einträge mit Fehlern: {{value}}',
    upToDate: 'Alles ist aktuell',
    onlyReminders: 'Nichts zu schreiben. Hinweise: {{value}}',
    written: 'Die Änderungen aus „{{name}}“ wurden geschrieben.',
    same: 'Dieses System stimmt mit „{{name}}“ überein.',
    nothingWritten: 'Es wurde nichts geschrieben.',
    savedAlways:
      'Es wurde nichts geschrieben. „Immer ignorieren“ wurde gespeichert.',
    errorsHint:
      'Diese Einträge wurden nicht geschrieben. Beheben Sie die Ursache wie angegeben und synchronisieren Sie erneut.',
    ignoredHint:
      'Diesmal ignoriert. Die nächste Synchronisierung fragt erneut.',
    remindersHint:
      'Von dieser Synchronisierung nicht geändert. Prüfen Sie, ob Sie sie deaktivieren, aktivieren oder löschen möchten.',
    more: 'Weitere Einträge unter „Details anzeigen“: {{value}}',
    departmentsNotWritten: 'Abteilungen nicht geschrieben',
    departmentsNotWrittenHint:
      'Konten ohne ihre Abteilungen geschrieben: {{value}}. Beheben Sie das Problem wie angegeben und synchronisieren Sie erneut.',
  },
  records: {
    columns: {
      time: 'Zeit',
      source: 'Quelle',
      result: 'Status',
      outcome: 'Ergebnis',
      actor: 'Ausgeführt von',
    },
    moreOf: 'Aktionen für die Synchronisierung vom {{time}}',
    allSources: 'Alle Quellen',
    unknownSource: 'Unbekannte Quelle',
    allResults: 'Alle Status',
    deleted: 'Gelöscht',
    unchanged: 'Keine Änderungen',
    nothingWritten: 'Es wurde nichts geschrieben',
    incomplete: 'Das Schreiben wurde nicht abgeschlossen',
    incompleteHint:
      'Geschriebene Daten bleiben erhalten und werden bei der nächsten Synchronisierung nicht doppelt erstellt.',
    emptyTitle: 'Noch keine Synchronisierungen',
    emptyDescription:
      'Unter „Quellen“ gestartete Synchronisierungen werden hier aufgeführt.',
    noMatch: 'Keine passenden Synchronisierungen',
    noMatchHint: 'Versuchen Sie eine andere Quelle oder einen anderen Status.',
  },
  record: {
    title: 'Details der Synchronisierung',
    finished: 'Abgeschlossen',
    read: 'Gelesen',
    usersRead: 'Benutzer: {{value}}',
    departmentsRead: 'Abteilungen: {{value}}',
    gone: 'Diese Synchronisierung ist nicht mehr vorhanden.',
    failed: 'Die Synchronisierung konnte nicht geladen werden.',
  },
  tree: {
    name: 'Abteilungen nach der Synchronisierung',
    change: 'Änderung',
    hint: 'In der Anordnung nach der Synchronisierung. Graue Abteilungen ändern sich nicht.',
    hintRecord: 'In ihrer Anordnung. Graue Abteilungen wurden nicht geändert.',
    showAll: 'Unveränderte Abteilungen anzeigen ({{value}})',
    showChanged: 'Nur geänderte anzeigen',
    renamed: 'Umbenannt',
    moved: 'Verschoben',
    was: 'Vorher: {{name}}',
    wasUnder: 'Vorher unter: {{name}}',
    top: 'oberste Ebene',
    renames:
      'Vorhandene Abteilung „{{name}}“ (Mitglieder: {{value}}), wegen gleichen Namens umbenannt',
    renamedBefore: 'Vorher: {{name}} (wegen gleichen Namens umbenannt)',
    container: 'Alle Abteilungen dieser Quelle kommen unter diese',
  },
  item: {
    name: 'Name',
    outcome: 'Ergebnis',
    expected: 'Erwartetes Ergebnis',
    notes: 'Hinweise',
    users: 'Benutzer',
    total: 'Gesamt: {{count}}',
    search: 'Namen, Benutzernamen oder E-Mail-Adressen suchen',
    empty: 'Keine Änderungen',
    noMatch: 'Keine Treffer',
    noMatchHint: 'Versuchen Sie einen anderen Suchbegriff oder Filter.',
    department: 'Abteilung',
    departments: 'Abteilungen',
  },
  outcome: {
    all: 'Alle Ergebnisse',
    create: 'Erstellt',
    link: 'Verknüpft',
    update: 'Aktualisiert',
    error: 'Fehler',
    ignore: 'Ignoriert',
    reminder: 'Hinweis',
    count: '{{outcome}} {{value}}',
    option: '{{outcome}} ({{value}})',
    separator: ', ',
  },
  change: {
    account: 'Mit Konto „{{to}}“ verknüpft',
    name: 'Name: {{from}} → {{to}}',
    email: 'E-Mail-Adresse: {{from}} → {{to}}',
    none: 'leer',
    placeholder: 'Platzhalter',
    primaryDepartment: 'Hauptabteilung: {{from}} → {{to}}',
    primaryDepartmentAdded: 'Hauptabteilung: {{to}}',
    primaryDepartmentEnded: 'Hauptabteilung: {{from}} → keine',
    departmentAdded: 'Weitere Abteilung: {{to}}',
    departmentEnded: 'Nicht mehr in: {{from}}',
  },
  note: {
    PERMISSION_SET_MISSING:
      'Der Berechtigungssatz für neue Konten ist nicht vorhanden. Ändern Sie ihn unter „Authentifizierung“.',
    CHANGED_SINCE_REVIEW:
      'Nach der Prüfung geändert. Die nächste Synchronisierung bearbeitet den Eintrag erneut.',
    WRITE_FAILED: 'Schreiben fehlgeschlagen. Synchronisieren Sie erneut.',
    IGNORED_ONCE:
      'Diesmal ignoriert. Die nächste Synchronisierung fragt erneut.',
    IGNORED_ALWAYS:
      'Immer ignoriert. Wiederherstellung in den Quelleneinstellungen möglich.',
    CREATE_DISABLED:
      '„Konten für neue Benutzer erstellen“ ist für diese Quelle deaktiviert',
    SOURCE_DISABLED:
      'In der Quelle deaktiviert, kann sich hier aber weiterhin anmelden',
    SOURCE_MISSING:
      'In der Quelle nicht gefunden. Bleibt in diesem System erhalten.',
    LOCAL_DISABLED: 'In diesem System deaktiviert. Nicht aktualisiert.',
    LOCAL_DELETED: 'In diesem System gelöscht. Wird nicht neu erstellt.',
    LINKED_AUTO: {
      both: 'Automatisch verknüpft: gleicher Benutzername und gleiche E-Mail-Adresse',
      email: 'Automatisch verknüpft: gleiche E-Mail-Adresse',
      username: 'Automatisch verknüpft: gleicher Benutzername',
    },
    LINKED_DISABLED:
      'Dieses Konto ist deaktiviert. Aktivieren Sie es, um die Anmeldung und Profilaktualisierung zu ermöglichen.',
    PROFILE_KEPT:
      'Name und E-Mail-Adresse werden weiterhin von „{{sourceName}}“ aktualisiert',
    PROFILE_TAKEN:
      'Name und E-Mail-Adresse werden jetzt von „{{sourceName}}“ aktualisiert',
    USERNAME_EMPTY: {
      taken: 'Benutzername bleibt leer: bereits vergeben',
      shared:
        'Benutzername bleibt leer: gleich wie bei einem anderen neuen Benutzer',
      invalid: 'Benutzername bleibt leer: entspricht nicht den Regeln',
    },
    EMAIL_MISSING:
      'Die Quelle enthält keine E-Mail-Adresse. Ein Platzhalter wird verwendet.',
    EMAIL_TAKEN:
      'Die E-Mail-Adresse ist bereits vergeben. Ein Platzhalter wird verwendet.',
    EMAIL_SHARED:
      'Gleiche E-Mail-Adresse wie „{{names}}“ in der Quelle. Ein Platzhalter wird verwendet.',
    EMAIL_KEPT:
      'Die neue E-Mail-Adresse wird von einem anderen Konto verwendet. Die aktuelle bleibt erhalten.',
    DEPARTMENT_NAME_INVALID:
      'Der Abteilungsname ist zu lang oder doppelt vorhanden. Ändern Sie ihn in der Quelle.',
    REPORTING_CYCLE:
      'Die Berichtswege bilden einen Kreis, daher werden keine Abteilungen geschrieben: {{people}}',
    DEPARTMENT_RENAMED:
      'Die vorhandene Abteilung mit diesem Namen wird in „{{newName}}“ umbenannt',
    DEPARTMENT_MOVED_BACK:
      'In diesem System verschoben. Wird an die Position der Quelle zurückgesetzt.',
    DEPARTMENT_STAY: 'Behält Namen und Position',
    DEPARTMENT_SKIPPED:
      'Die Abteilung „{{departments}}“ wird nicht synchronisiert, nur das Konto.',
    DEPARTMENT_RECREATED: 'In diesem System gelöscht, aber noch in der Quelle',
    DEPARTMENT_NAME_CONVERTED: '„/“ im Namen wurde in „／“ umgewandelt',
    PARENT_SKIPPED:
      'Nicht synchronisiert, weil die übergeordnete Abteilung „{{name}}“ es nicht ist',
    MEMBERSHIP_NOT_WRITTEN:
      'Das Konto wurde geschrieben, die Abteilung nicht. Synchronisieren Sie erneut.',
    MEMBERSHIP_KEPT: '{{departments}} bleibt als weitere Abteilung erhalten',
    LEADER_VACANT: '{{departments}} hat danach keine Leitung',
    PROFILE_KEPT_WITH_DEPARTMENT:
      'Name, E-Mail-Adresse und Hauptabteilung werden weiterhin von „{{sourceName}}“ aktualisiert',
    PROFILE_TAKEN_WITH_DEPARTMENT:
      'Name, E-Mail-Adresse und Hauptabteilung werden jetzt von „{{sourceName}}“ aktualisiert',
  },
  errors: {
    failed: 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
    denied: 'Sie dürfen die Benutzersynchronisierung nicht verwalten.',
    invalid:
      'Einige Einstellungen sind ungültig. Prüfen Sie sie und versuchen Sie es erneut.',
    tooLarge:
      'Die Anfrage ist größer, als der Server erlaubt. Bitten Sie einen Administrator, das Limit zu erhöhen, oder verkleinern Sie den Umfang.',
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
