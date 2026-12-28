import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'Rollen und Berechtigungen',
  refresh: 'Aktualisieren',
  permissionManagementDescription:
    'Legen Sie fest, welche Seiten jede Rolle öffnen, welche Aktionen sie ausführen und welche Daten sie sehen darf.',
  rolesDescription:
    'Legen Sie fest, auf welche Seiten und Aktionen jede Rolle zugreifen darf.',
  createRoleAction: 'Erstellen',
  deleteRole: 'Rolle löschen',
  deleteRoleHint:
    'Rolle „{{name}}“ löschen? Mitglieder verlieren die Berechtigungen, die sie nur über diese Rolle erhalten haben.',
  roleKeyHint:
    'Der Rollenschlüssel kann nach dem Erstellen nicht mehr geändert werden.',
  editRole: 'Rolle bearbeiten',
  dataRules: 'Datenregeln',
  chooseRecords: 'Bestimmte Datensätze auswählen',
  recordsRequired: 'Wählen Sie mindestens einen Datensatz aus.',
  noRecords: 'Keine Datensätze verfügbar',
  moreRecords: 'Weitere Datensätze laden',
  wideDefault:
    'Der Standardzugriff für {{name}} umfasst alle Datensätze. Ein engerer Rollenbereich schränkt diesen Zugriff nicht ein. Verwenden Sie dafür eine Einschränkungsregel.',
  wideRoleDefault:
    'Der Standardzugriff umfasst für diese Aktion alle Datensätze. Ein engerer Rollenbereich schränkt den Zugriff nicht ein.',
  dataRulesDescription:
    'Standardzugriff, Rollenbereiche und Freigaben werden zusammengeführt, danach werden eingeschränkte Datensätze ausgeschlossen. Aktionen benötigen weiterhin eigene Berechtigungen.',
  noDataRules: 'In dieser Anwendung sind keine Datenregeln installiert',
  listChanged: 'Die Liste hat sich geändert. Versuchen Sie es erneut.',
  defaultAccess: {
    title: 'Standardzugriff',
    scopeHint:
      'Wer eine Aktion ausführen darf, erreicht damit auch die hier dafür gewählten Datensätze.',
    kindBusiness: 'Geschäftsvorgänge',
    kindTable: 'Datentabelle',
    kindLabel: '{{title}} ({{kind}})',
    keyFromName: 'Aus dem Regelnamen übernommen. Sie können den Wert ändern.',
    keyFromResource:
      'Aus dem Geschäftsobjekt übernommen. Sie können den Wert ändern.',
    noResourcesShort: 'Keine konfigurierbaren Objekte verfügbar',
    scopeInvalid:
      'Wählen Sie einen gültigen Datenbereich oder vervollständigen Sie die Filterbedingungen.',
    deleteChanged:
      'Diese Regel wurde geändert oder entfernt. Die Liste wurde aktualisiert; prüfen Sie die Regel, bevor Sie sie löschen.',
    filterDescription:
      'Übernehmen Sie die Bedingungen in die Regel. Wirksam werden sie, sobald Sie die Regel speichern.',
    fieldLabels: {
      name: 'Name',
      id: 'ID',
    },
    delete: 'Löschen',
    description:
      'Erweitert den Datenzugriff von Benutzern, die eine Aktion ausführen dürfen. Er wird mit den Bereichen ihrer Rollen kombiniert und durch Einschränkungsregeln begrenzt.',
    new: 'Neuer Standardbereich',
    edit: 'Details des Standardbereichs',
    resource: 'Geschäftsobjekt',
    chooseResource: 'Geschäftsobjekt auswählen',
    scopesAfterResource:
      'Wählen Sie ein Geschäftsobjekt, um den Datenbereich für jede Aktion festzulegen.',
    action: 'Aktion',
    scope: 'Datenbereich',
    scopes: 'Aktionen und Datenbereiche',
    none: 'Kein Standardbereich',
    all: 'Alle Datensätze',
    custom: 'Benutzerdefinierter Filter',
    records: 'Ausgewählte Datensätze ({{count}})',
    retained: 'Vorhandene Konfiguration beibehalten',
    search: 'Geschäftsobjekte oder Schlüssel suchen',
    noResources:
      'Für alle verfügbaren Geschäftsobjekte gibt es bereits eine Standardregel, oder es sind keine konfigurierbaren Objekte registriert.',
    unsupported:
      'Diese Regel enthält eine Konfiguration, die im aktuellen Plugin-Katalog fehlt. Sie bleibt erhalten und wird schreibgeschützt angezeigt.',
    changed:
      'Diese Regel wurde während Ihrer Bearbeitung geändert oder entfernt. Laden Sie sie vor dem Speichern neu. Ihre Änderungen wurden nicht gespeichert.',
    duplicate:
      'Für diesen Schlüssel oder dieses Geschäftsobjekt gibt es bereits eine Standardregel. Verwenden Sie einen anderen Schlüssel oder bearbeiten Sie die vorhandene Regel.',
    invalid:
      'Die Konfiguration wurde nicht akzeptiert. Prüfen Sie Geschäftsobjekt, Aktion und Datenbereich.',
    keyRequired:
      'Geben Sie einen Schlüssel ein. options, subjects und records sind nicht zulässig.',
    resourceRequired: 'Wählen Sie ein Geschäftsobjekt aus.',
    reload: 'Regel neu laden',
    saved: 'Standardbereich „{{name}}“ gespeichert',
    deleted: 'Standardbereich „{{name}}“ gelöscht',
    deleteTitle: 'Standardbereich „{{name}}“ löschen?',
    deleteHint:
      'Der Zugriff, den diese Regel standardmäßig gewährt, entfällt. Rollenberechtigungen und andere Regeln bleiben bestehen. Dies kann nicht rückgängig gemacht werden.',
    back: 'Zurück zu den Standardbereichen',
    open: 'Anzeigen / bearbeiten',
    emptyTitle: 'Noch kein Standardzugriff',
    emptyHint:
      'Fügen Sie einen hinzu, damit alle mit Operationsberechtigung die gewählten Datensätze erreichen.',
  },
  sharingRules: {
    title: 'Freigaberegeln',
    description:
      'Geben Sie bestimmte Datensätze für bestimmte Personen frei, zusätzlich zu dem, was ihre Rollen erlauben. Eine Freigaberegel gibt nie alle Datensätze frei.',
    new: 'Neue Freigaberegel',
    edit: 'Freigaberegel',
    search: 'Regeln, Objekte oder Personen suchen',
    rule: 'Regel',
    sentenceHeader: 'In einem Satz',
    sentence: '{{resource}} ({{scopes}}) freigeben für: {{subjects}}',
    none: 'Nicht freigegeben',
    nobody: 'noch niemand',
    name: 'Regelname',
    namePlaceholder: 'Zum Beispiel „Vertriebsleitung sieht Kunden des Teams“',
    scope: 'Freigegebene Datensätze',
    scopeHint:
      'Wählen Sie die Aktionen und jeweils die Datensätze, die Sie freigeben. Aktionen, die Sie überspringen möchten, lassen Sie auf „Nicht freigegeben“.',
    subjects: 'Freigegeben für',
    subjectsRequired:
      'Wählen Sie mindestens eine Person, Rolle oder Gruppe aus.',
    reason: 'Grund (optional)',
    reasonPlaceholder: 'Warum diese Personen die Datensätze benötigen',
    noResources: 'Kein Geschäftsobjekt kann freigegeben werden',
    saved: 'Freigaberegel „{{name}}“ gespeichert',
    deleted: 'Freigaberegel „{{name}}“ gelöscht',
    deleteTitle: 'Freigaberegel „{{name}}“ löschen?',
    deleteHint:
      'Die genannten Personen verlieren die freigegebenen Datensätze, sofern keine Rolle oder andere Regel sie weiterhin gewährt. Dies kann nicht rückgängig gemacht werden.',
    changed:
      'Diese Regel wurde während Ihrer Bearbeitung geändert oder entfernt. Laden Sie sie vor dem Speichern neu. Ihre Änderungen wurden nicht gespeichert.',
    duplicate:
      'Dieser Schlüssel wird bereits verwendet. Wählen Sie einen anderen.',
    emptyTitle: 'Noch keine Freigaberegeln',
    emptyHint:
      'Fügen Sie eine hinzu, um bestimmten Personen Datensätze außerhalb ihrer Rollen zu geben.',
  },
  restrictionRules: {
    title: 'Einschränkungsregeln',
    description:
      'Legen Sie fest, worauf bestimmte Personen höchstens zugreifen dürfen, unabhängig von ihren Rollen und anderen Regeln.',
    new: 'Neue Einschränkungsregel',
    edit: 'Einschränkungsregel',
    search: 'Regeln, Objekte oder Personen suchen',
    rule: 'Regel',
    sentenceHeader: 'In einem Satz',
    sentence: 'Höchstens erlaubt für {{subjects}} bei {{resource}}: {{scopes}}',
    none: 'Keine Einschränkung',
    nobody: 'noch niemand',
    name: 'Regelname',
    namePlaceholder:
      'Zum Beispiel „Praktikanten sehen keine archivierten Verträge“',
    scope: 'Weiterhin erlaubt',
    scopeHint:
      'Wählen Sie, worauf jede Aktion noch zugreifen darf. Alles andere wird verweigert, auch wenn eine Rolle oder andere Regel es erlaubt.',
    subjects: 'Gilt für',
    subjectsRequired:
      'Wählen Sie mindestens eine Person, Rolle oder Gruppe aus.',
    reason: 'Grund (optional)',
    reasonPlaceholder: 'Warum diese Personen eingeschränkt werden',
    noResources: 'Kein Geschäftsobjekt kann eingeschränkt werden',
    saved: 'Einschränkungsregel „{{name}}“ gespeichert',
    deleted: 'Einschränkungsregel „{{name}}“ gelöscht',
    deleteTitle: 'Einschränkungsregel „{{name}}“ löschen?',
    deleteHint:
      'Die genannten Personen erhalten wieder vollen Zugriff gemäß ihren Rollen und anderen Regeln. Dies kann nicht rückgängig gemacht werden.',
    changed:
      'Diese Regel wurde während Ihrer Bearbeitung geändert oder entfernt. Laden Sie sie vor dem Speichern neu. Ihre Änderungen wurden nicht gespeichert.',
    duplicate:
      'Dieser Schlüssel wird bereits verwendet. Wählen Sie einen anderen.',
    emptyTitle: 'Noch keine Einschränkungsregeln',
    emptyHint:
      'Fügen Sie eine hinzu, um die für bestimmte Personen erreichbaren Datensätze zu begrenzen.',
  },
  permissionCheck: {
    key: {
      title: 'API-Schlüssel',
      step: 'Schlüssel',
      disabled:
        'Dieser Schlüssel ist deaktiviert: Alle Anfragen damit werden abgelehnt.',
      expired:
        'Dieser Schlüssel ist abgelaufen: Alle Anfragen damit werden abgelehnt.',
      unbounded:
        'Der Schlüssel darf alles, was die Rollen des Inhabers erlauben, mit Ausnahme des Seitenzugriffs.',
      bounded:
        'Vom Schlüssel erlaubte Aktionen: {{count}}. Er erreicht nur, was auch die Rollen des Inhabers und die Datenregeln erlauben.',
      personless:
        'Er steht für keine Person: Standardzugriff und Freigaberegeln, die sich auf „mich“ beziehen, geben ihm keine Datensätze. Einschränkungsregeln gelten trotzdem.',
      objects: '{{business}}: begrenzt auf ausgewählte Datensätze ({{count}}).',
      stepUnbounded:
        'Der Schlüssel schränkt nichts ein: Es entscheiden die Rollen des Inhabers.',
      stepMissing:
        'Der Schlüssel enthält diese Aktion nicht, daher wird sie abgelehnt.',
      stepHumanOnly:
        'Diese Aktion ist Personen vorbehalten: Kein Schlüssel darf sie ausführen, egal, was er enthält.',
      stepSkipped:
        'Nicht geprüft: Der Schlüssel hat die Aktion abgelehnt, bevor Rollen und Datenregeln gelesen wurden.',
      stepCovers: 'Der Schlüssel enthält diese Aktion.',
      configured: 'Konfiguriert für {{scope}}: {{records}}.',
      reached: 'Derzeit erreichbar: {{records}}.',
      recordsFailed:
        'Es konnte nicht ermittelt werden, welche dieser Datensätze derzeit erreichbar sind. Versuchen Sie es erneut.',
      leftOut:
        'Durch die Rollen und Datenregeln unten ausgeschlossen: {{records}}.',
      intersection:
        'Erreichbar sind die Datensätze, die sowohl der Schlüssel als auch die Rollen und Datenregeln unten zulassen.',
      allRecords: 'alle Datensätze',
      noRecords: 'keine Datensätze',
      roles: 'Rollen des Schlüsselinhabers',
      unrestricted:
        'Der Schlüsselinhaber hat eine uneingeschränkte Rolle; der Schlüssel darf trotzdem nur, was er enthält.',
      noRoles: 'Der Schlüsselinhaber hat keine Rolle.',
      ownSet: 'der eigene Berechtigungssatz des Schlüssels',
      ownSetTitle: 'Eigener Berechtigungssatz des Schlüssels',
      ownSetHint:
        'Der Schlüssel erhält seinen Zugriff über einen Berechtigungssatz, der mit ihm erstellt wurde. Dieser ist keine Rolle und erscheint nicht unter „Rollen“.',
      stepRoleNone: 'Keine Rolle des Schlüsselinhabers erlaubt sie.',
      chosen: 'ausgewählte Datensätze ({{count}}): {{ids}}',
    },
    subjectKind: 'Wer',
    member: 'Mitglied',
    title: 'Berechtigungsprüfung',
    description:
      'Prüfen Sie, was ein Mitglied oder API-Schlüssel darf und ob die Berechtigungen stimmig konfiguriert sind.',
    user: 'Benutzer',
    searchUser: 'Benutzer nach Name oder E-Mail suchen',
    noUsers: 'Kein passender Benutzer',
    changeUser: 'Anderen Benutzer auswählen',
    pickUser:
      'Wählen Sie einen Benutzer aus, um seine Berechtigungen anzuzeigen.',
    mode: 'Umfang der Prüfung',
    all: 'Alle Berechtigungen',
    one: 'Eine Seite oder Aktion prüfen',
    roles: 'Rollen',
    noRoles: 'Dieser Benutzer hat keine Rolle',
    unrestricted:
      'Dieser Benutzer hat eine uneingeschränkte Rolle: Jede Prüfung fällt positiv aus.',
    withinScope: 'Innerhalb eines Datenbereichs',
    scopeTitle: 'Erreichbare Datensätze',
    scopeConditions: 'Bedingungen:',
    fromRoles: 'aus {{roles}}',
    object: 'Objekt',
    chooseObject: 'Objekt auswählen',
    action: 'Aktion',
    chooseAction: 'Aktion auswählen',
    can: 'Darf „{{action}}“ für {{object}} ausführen',
    canWithin:
      'Darf „{{action}}“ für {{object}} innerhalb eines Datenbereichs ausführen',
    cannot: 'Darf „{{action}}“ für {{object}} nicht ausführen',
    stepRole: 'Rollen',
    stepRoleBy: 'Erlaubt durch',
    openRole: 'Diese Rolle öffnen',
    stepRoleNone: 'Keine Rolle dieses Benutzers erlaubt sie.',
    step: {
      defaultAccess: 'Standardzugriff ergänzt',
      sharingRules: 'Freigaberegeln ergänzen',
      restrictionRules: 'Einschränkungsregeln begrenzen',
    },
    noRules: 'Keine Regel trifft zu',
    notInstalled: 'In dieser Anwendung nicht installiert.',
    view: 'Anzeige',
    checkAccess: 'Zugriff prüfen',
    pickKey: 'Wählen Sie einen Schlüssel aus, um zu sehen, was er darf.',
    summary: 'Erlaubt je Tab',
    allowedCount: 'erlaubt',
    overviewHint:
      'Was derzeit erlaubt ist, wie der Server es entscheidet und im Aufbau des Rolleneditors. Schreibgeschützt: Änderungen nehmen Sie unter „Rollen“ vor.',
    fromOther: 'Erlaubt',
    scopeOf: '{{action}}: innerhalb eines Datenbereichs',
    why: 'Warum?',
    openPage: 'Seite öffnen',
    canOpen: 'Kann „{{object}}“ öffnen',
    cannotOpen: 'Kann „{{object}}“ nicht öffnen',
    stepUnrestricted: 'Eine uneingeschränkte Rolle erlaubt alles.',
    stepScope: 'Datenbereich',
    pageNoScope:
      'Eine Seite lässt sich öffnen oder nicht; Datenbereiche gelten für die Aktionen, die sie verwendet.',
    switchNoScope:
      'Diese Aktion wird nur als Ganzes erlaubt oder verweigert; sie hat keinen Datenbereich.',
    denial: {
      noGrant: 'Keine Rolle gewährt sie.',
      humanOnly:
        'Das darf nur eine Person ausführen, niemals ein API-Schlüssel.',
      noRecords:
        'Eine Rolle gewährt sie, aber ihr Datenbereich umfasst keine Datensätze.',
      keyDisabled: 'Der Schlüssel ist deaktiviert.',
      keyExpired: 'Der Schlüssel ist abgelaufen.',
      keyScope: 'Der Schlüssel enthält diese Aktion nicht.',
      unknown: 'Dieses Objekt stellt diese Aktion nicht mehr bereit.',
      other: 'Verweigert. Die technische Debug-Ansicht nennt die Gründe.',
    },
    layer: {
      role: 'Rollenbereich:',
      defaultAccess: 'Standardzugriff:',
      sharingRules: 'Freigaberegeln:',
      restrictionRules: 'Einschränkungsregeln:',
      keyScope: 'Begrenzung durch API-Schlüssel:',
      none: 'keine',
    },
    consistency: {
      title: 'Seiten und Aktionen',
      count: 'Zu prüfen: {{count}}',
      fine: 'Stimmig',
      none: 'Jede Seite, die sich hier öffnen lässt, kann ihre Daten anzeigen, und jede erlaubte Aktion liegt auf einer dieser Seiten.',
      emptyPage:
        '„{{page}}“ lässt sich öffnen, aber „{{object}} · {{action}}“ ist deaktiviert: Die Seite bleibt leer oder antwortet mit 403.',
      unreachable:
        'Für „{{object}}“ sind Aktionen aktiviert, aber keine der zugehörigen Seiten lässt sich öffnen ({{pages}}): Die Aktionen funktionieren nur über die API.',
    },
    editor: {
      objectsHint:
        'Markierte Aktionen sind derzeit erlaubt. „Warum?“ zeigt die Rollen und Datenregeln dahinter.',
      missingPage:
        'Kein Zugriff auf {{pages}}: Diese Aktionen funktionieren nur über andere Seiten oder die API.',
      settingsVisible: 'In den Systemeinstellungen sichtbar: {{pages}}.',
      settingsNoneVisible:
        'In den Systemeinstellungen ist keine Seite sichtbar.',
      pageOpens: 'Diese Seite lässt sich öffnen',
      pageClosed: 'Diese Seite lässt sich nicht öffnen',
      pageNotOpen:
        'Aktionen sind aktiviert, aber die Seite lässt sich nicht öffnen.',
      pageMissingView:
        'Die Seite lässt sich öffnen, bleibt aber leer, weil die Berechtigung zum Anzeigen ihrer Inhalte fehlt.',
    },
    lowLevel: {
      title: 'Technische Debug-Ansicht',
      hint: 'Für die technische Analyse: die zugrunde liegenden Datentabellen und die Bedingungen, die die Datenbankschicht anwendet.',
      none: 'Keine Datentabelle registriert',
      unrestricted: 'uneingeschränkte Rolle',
      everything: 'alle Datensätze und Felder',
    },
    health: {
      title: 'Zustand der Konfiguration',
      issues: 'Zu prüfen: {{count}}',
      fine: 'Die Konfiguration ist stimmig, es ist nichts zu beheben.',
      storedGrants: 'Gespeicherte Berechtigungen, die nicht mehr gelten',
      storedGrantsHint:
        'Diese Berechtigungen sind noch in einer Rolle gespeichert, bewirken aber nichts mehr, weil sich ihr Ziel geändert hat oder nicht mehr existiert. Öffnen Sie die Rolle, um sie zu entfernen.',
      grants: 'gewährt {{object}} · {{action}}',
      writeGrant:
        'hat eine nicht mehr gültige Schreibberechtigung bei {{field}}',
      hidden: 'Ressourcen, die in keinem Tab erscheinen',
      hiddenHint:
        'Sie sind mit Aktionen registriert, erscheinen aber in keinem Tab des Rolleneditors. Dort können sie daher keiner Rolle erteilt werden.',
      untitled: 'Seiten, die nur ihren Pfad als Namen haben',
      untitledHint:
        'Die Routen dieser Seiten haben keinen Titel, daher zeigt der Rolleneditor den Pfad. Geben Sie der Route einen Navigations- oder Breadcrumb-Titel.',
      none: 'Nichts gefunden',
      problems: {
        unknownAction: 'Die Anwendung stellt diese Aktion nicht mehr bereit.',
        invalidPolicy:
          'Die gespeicherten Einstellungen passen nicht mehr zu dieser Aktion.',
        invalidWriteGrant:
          'Sie nennt ein Feld oder eine Beziehung, die nicht beschreibbar ist.',
      },
    },
    grantProblems: {
      unknownAction: 'Unbekannte Aktion: {{action}}',
      unknownScope: 'Unbekannter Datenbereich: {{scope}}',
      invalidScope: 'Ungültiger Wert für den Datenbereich {{scope}}',
      scopeNotOffered:
        'Für den Datenbereich {{scope}} ist {{selection}} nicht verfügbar',
      duplicateScope: 'Der Datenbereich {{scope}} ist doppelt festgelegt',
      invalidPolicy: 'Die gespeicherten Einstellungen sind ungültig',
      unregisteredType:
        'Der Datenbereich {{scope}} gilt für den nicht registrierten Ressourcentyp {{resourceType}}',
      noRecordAccess:
        'Der Datenbereich {{scope}} gilt für den Ressourcentyp {{resourceType}}, der keine Datenbereiche unterstützt',
      fieldNotWritable:
        '„{{field}}“ ist kein beschreibbares skalares Feld von „{{collection}}“',
      relationNotFound: '„{{collection}}“ hat keine Beziehung „{{relation}}“',
      relationTargetNotFound:
        'Das Ziel „{{target}}“ der Beziehung „{{relation}}“ existiert nicht',
      throughNotSupported:
        'through setzt eine belongsToMany-Beziehung voraus; „{{relation}}“ ist keine',
      throughNotFound:
        'Die Zwischentabelle „{{through}}“ der Beziehung „{{relation}}“ existiert nicht',
    },
    reasons: {
      granted: '{{source}} erlaubt {{target}}.',
      unrestricted: 'Uneingeschränkter Zugriff erlaubt {{target}}.',
      noGrant: 'Keine Berechtigung erlaubt {{target}}.',
      grantInvalid:
        '{{source}} gewährt {{target}}, die Berechtigung gilt aber nicht mehr.',
      fieldNotAllowed:
        'Mindestens ein Feld ist für Eingabe, Ausgabe, Filter, Sortierung oder Gruppierung nicht erlaubt.',
      unknownField: '{{target}} fragt ein nicht registriertes Feld ab.',
      noRecordAccess: 'Kein Datenbereich erlaubt diese Aktion.',
      emptyRecordAccess: 'Der Datenbereich umfasst keine Datensätze.',
      databaseUnavailable:
        'Die Datenbankberechtigungen sind ohne Datenbankverbindung installiert.',
      userRequired:
        'Der Datenbereich hängt von einem angemeldeten Benutzer ab.',
    },
  },
  ruleSubjects: {
    appliesTo: 'Gilt für',
    preview: 'Vorschau',
    addSubject: 'Hinzufügen',
    removeSubject: '{{name}} entfernen',
    addSubjectTitle: 'Personen hinzufügen',
    addSubjectDescription: 'Wählen Sie eine oder mehrere Optionen: {{types}}.',
    subjectType: 'Art',
    searchSubjects: 'Suchen',
    noSubjects: 'Keine Treffer',
    required: 'Pflichtfeld',
    coversEveryone:
      'Gilt für alle, die sich anmelden können, auch für später hinzugefügte Personen.',
    coversEveryoneAndOthers:
      '„{{name}}“ umfasst bereits alle anderen Einträge, auch später hinzugefügte Personen. Die anderen bleiben in der Regel und gelten für sich, sobald Sie „{{name}}“ entfernen.',
    coversAny:
      'Gilt für alle, auf die mindestens einer dieser Einträge zutrifft.',
  },
  unnamedPage: 'Unbenannte Seite ({{path}})',
  keyConflict: 'Dieser Rollenschlüssel wird bereits verwendet.',
  userPermissions: 'Benutzer und Konten',
  readUsers: 'Benutzer anzeigen',
  createUsers: 'Benutzer erstellen',
  updateUsers: 'Benutzer bearbeiten',
  assignRole: 'Rollen zuweisen',
  identityConflict:
    'Diese E-Mail-Adresse oder dieser Benutzername wird bereits verwendet.',
  signInAgain: 'Erneut anmelden',
  reload: 'Rolle neu laden',
  roles: 'Rollen',
  roleSearch: 'Rollennamen suchen',
  newRole: 'Neue Rolle',
  roleName: 'Rollenname',
  key: 'Schlüssel',
  actions: 'Aktionen',
  actionsFor: 'Aktionen für {{name}}',
  clear: 'Filter zurücksetzen',
  save: 'Speichern',
  cancel: 'Abbrechen',
  saving: 'Wird gespeichert…',
  confirm: 'Bestätigen',
  enable: 'Aktivieren',
  disable: 'Deaktivieren',
  revokeSessions: 'Sitzungen beenden',
  saved: '„{{name}}“ gespeichert',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'Geben Sie einen Wert ein',
  protected: 'Geschützt',
  protectedHint:
    'Diese Rolle ist geschützt. Nur ausdrücklich zugelassene Änderungen sind möglich.',
  unsaved: 'Ungespeicherte Änderungen',
  discardTitle: 'Änderungen verwerfen?',
  discardHint: 'Ihre ungespeicherten Änderungen gehen verloren.',
  keepEditing: 'Weiter bearbeiten',
  failed: 'Anfrage fehlgeschlagen. Versuchen Sie es erneut.',
  invalidRequest:
    'Einige Werte sind ungültig. Prüfen Sie Ihre Eingaben oder Filter und versuchen Sie es erneut.',
  retry: 'Erneut versuchen',
  loading: 'Wird geladen',
  loadMore: 'Mehr laden ({{shown}} von {{total}})',
  loadingMore: 'Wird geladen…',
  denied: 'Sie haben keinen Zugriff. Wenden Sie sich an einen Administrator.',
  missing: 'Dieser Datensatz existiert nicht oder wurde gelöscht.',
  conflict:
    'Die Anfrage steht im Konflikt mit den aktuellen Daten. Prüfen Sie den neuesten Stand, bevor Sie es erneut versuchen.',
  sessionEnded: 'Ihre Sitzung ist beendet. Melden Sie sich erneut an.',
  access: 'Zugriff',
  menuPages: 'Menüseiten',
  otherPages: 'Weitere Seiten',
  permissionReadOnlyHint: 'Diese Berechtigungen sind schreibgeschützt.',
  noRecordScope: 'Standardregeln verwenden',
  permissionFilter: {
    limit: 'Bis zu 20 Bedingungen',
    configure: 'Bedingungen',
    title: 'Datensatzfilter konfigurieren',
    description:
      'Übernehmen Sie die Bedingungen in die Rolle. Wirksam werden sie, sobald Sie die Rolle speichern.',
    all: 'Alle Bedingungen erfüllen',
    any: 'Mindestens eine Bedingung erfüllen',
    field: 'Feld',
    operator: 'Operator',
    valueType: 'Werttyp',
    value: 'Wert',
    text: 'Text',
    number: 'Zahl',
    boolean: 'Ja/Nein',
    true: 'Ja',
    false: 'Nein',
    add: 'Bedingung hinzufügen',
    remove: 'Entfernen',
    cancel: 'Abbrechen',
    apply: 'Übernehmen',
    invalid:
      'Wählen Sie gültige Felder und füllen Sie alle Werte aus. Mindestens eine Bedingung ist erforderlich.',
    advanced:
      'Dieser Filter enthält erweiterte Bedingungen. Er bleibt unverändert, solange Sie ihn nicht ausdrücklich neu konfigurieren.',
    reconfigure: 'Neu konfigurieren',
    operators: {
      $eq: 'Ist gleich',
      $ne: 'Ist nicht gleich',
      $includes: 'Enthält',
      $gt: 'Größer als',
      $gte: 'Mindestens',
      $lt: 'Kleiner als',
      $lte: 'Höchstens',
      $empty: 'Ist leer',
      $notEmpty: 'Ist nicht leer',
    },
  },
  copyOfRole: '{{name}} (Kopie)',
  selectRole: 'Rolle auswählen',
  duplicateRole: 'Als neue Rolle duplizieren',
  rename: 'Umbenennen',
  renameTitle: 'Rolle umbenennen',
  discardChanges: 'Änderungen verwerfen',
  unrestrictedRole: 'Alle Berechtigungen',
  openPage: 'Zugriff erlauben',
  escalation: {
    roles:
      'Wer Rollen erstellen oder ändern darf, kann jeder Rolle jede Berechtigung erteilen, auch der eigenen. Der Server begrenzt dies nicht auf die eigenen Berechtigungen. Erteilen Sie dies nur vertrauenswürdigen Administratoren.',
    users:
      'Mit einer Rolle erhalten Benutzer alles, was sie erlaubt; das gilt auch für Administratorrollen. Erteilen Sie dies nur vertrauenswürdigen Administratoren.',
    deleteUsers:
      'Beim Löschen von Benutzern werden ihre Konten endgültig entfernt: Sie können sich nicht mehr anmelden, und dies kann nicht rückgängig gemacht werden. Erteilen Sie dies nur vertrauenswürdigen Administratoren.',
  },
  reviewAndSave: 'Prüfen und speichern',
  unsavedRisky:
    'Ungespeicherte Änderungen (enthält Berechtigungen mit hohem Risiko)',
  review: {
    extensionRisky: 'Hohes Risiko: {{count}}',
    title: 'Änderungen prüfen',
    description_one:
      'Prüfen Sie {{count}} Änderung vor dem Speichern. Mitglieder sind nicht aufgeführt: Hinzufügen und Entfernen wirkt sofort.',
    description_other:
      'Prüfen Sie diese {{count}} Änderungen vor dem Speichern. Mitglieder sind nicht aufgeführt: Hinzufügen und Entfernen wirkt sofort.',
    highRisk_one:
      '{{count}} Änderung erteilt Berechtigungen mit hohem Risiko. Vergewissern Sie sich, dass alle Mitglieder dieser Rolle sie haben sollen.',
    highRisk_other:
      '{{count}} Änderungen erteilen Berechtigungen mit hohem Risiko. Vergewissern Sie sich, dass alle Mitglieder dieser Rolle sie haben sollen.',
    role: 'Rolle',
    lapsedRemoved: 'Ungültige Berechtigung {{name}} entfernt',
    other: 'Datensatzfilter geändert',
    tabs: {
      menus: 'Seitenzugriff',
      objects: 'Geschäftsvorgänge',
      settings: 'Systemeinstellungen',
    },
    added: 'Erlaubt',
    removed: 'Entfernt',
    scope: 'Bereich geändert',
    ownerAction: '{{owner}}: {{action}}',
    scopeChange: 'Von „{{before}}“ zu „{{after}}“',
    scopeSet: 'Bereich: {{scope}}',
    scopeFilter: 'Bedingungen von „{{scope}}“ geändert',
    scopeOf: '{{name}}: {{change}}',
    back: 'Weiter bearbeiten',
    confirm: 'Bestätigen und speichern',
  },
  ruleHints: {
    inEffect:
      'Wirksame Datenregeln: {{rules}}. Sie erweitern und begrenzen, was diese Rolle sehen kann.',
    defaults: 'Standardzugriff: {{count}}',
    sharing: 'Freigaberegeln: {{count}}',
    restrictions: 'Einschränkungsregeln: {{count}}',
    wide: 'Durch den Standardzugriff sieht jede Rolle, die diese Tabelle anzeigen darf, alle Datensätze. Schränken Sie ihn gegebenenfalls unter „Datenregeln“ ein.',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'Bereiche der Rolle',
  sectionPermissions: 'Berechtigungen',
  roleCreated: 'Rolle „{{name}}“ erstellt',
  roleRenamed: 'Rolle in „{{name}}“ umbenannt',
  roleDuplicated: 'Rolle als „{{name}}“ dupliziert',
  roleDeleted: 'Rolle „{{name}}“ gelöscht',
  members: {
    removeTitle: '{{name}} aus dieser Rolle entfernen?',
    removeHint:
      'Was nur diese Rolle erlaubt hat, entfällt sofort. Ungespeicherte Änderungen an Berechtigungen sind nicht betroffen.',
    checkPermissions: 'Berechtigungen prüfen',
    tab: 'Mitglieder',
    empty: 'Diese Rolle hat noch keine Mitglieder',
    member: 'Mitglied',
    type: 'Typ',
    add: 'Mitglieder hinzufügen',
    addTitle: 'Mitglieder hinzufügen',
    addDescription: 'Hinzugefügte Personen erhalten diese Rolle sofort.',
    search: 'Nach Namen suchen',
    noMatches: 'Keine Treffer',
    alreadyMember: 'Bereits Mitglied',
    addOne: 'Hinzufügen',
    addMember: '{{name}} hinzufügen',
    added: '{{name}} hinzugefügt',
    remove: 'Entfernen',
    removeMember: '{{name}} entfernen',
    removed: '{{name}} entfernt',
    keepOne: 'Diese Rolle muss mindestens ein Mitglied behalten.',
    onlyTypes: 'Diese Rolle kann nur vergeben werden an: {{types}}.',
    typeNotAllowed: 'Diese Rolle kann nicht vergeben werden an: {{type}}.',
    immediate:
      'Mitglieder werden sofort hinzugefügt oder entfernt. Ungespeicherte Änderungen an Berechtigungen sind nicht betroffen.',
  },
  keyPermissions: {
    missing: 'Ihnen fehlt: {{actions}}',
    quick: 'Schnelleinstellungen',
    template: 'Mit einer Vorlage beginnen…',
    readOnly: 'Nur lesen',
    everything: 'Alles, was ich darf',
    clear: 'Leeren',
    hiddenSummary:
      'API-Schlüssel können weder Seitenzugriff noch Personen vorbehaltene Aktionen erhalten (Bereiche: {{count}}). Diese Berechtigungen sind ausgeblendet.',
    hiddenPagesOnly:
      'API-Schlüssel können keinen Seitenzugriff erhalten. Die Seitenberechtigungen sind ausgeblendet. Sensible und risikoreiche Aktionen werden nie automatisch ausgewählt. Aktivieren Sie einzeln, was der Schlüssel benötigt.',
    hiddenShow: 'Ausgeblendete anzeigen',
    hiddenHide: 'Ausblenden',
    hiddenPages: 'Gesamter Seitenzugriff',
    selectedRecords: 'Ausgewählte Datensätze',
    recordsChosen: 'Ausgewählte Datensätze: {{count}}',
  },
  permissionEditor: {
    savedScope: 'Gespeicherter Bereich',
    menusTab: 'Seitenzugriff',
    objectsTab: 'Geschäftsvorgänge',
    settingsTab: 'Systemeinstellungen',
    noMenus: 'Keine Seiten',
    openView: '„{{action}}“ aktivieren',
    opensWith: 'Wird mit „{{action}}“ angezeigt',
    objects: 'Aktionen',
    search: 'Objekte oder Aktionen suchen',
    clearSearch: 'Suche löschen',
    noResults: 'Keine passenden Objekte oder Aktionen',
    empty:
      'Diese Anwendung stellt noch keine Aktionen bereit. Aktionen wie „Kunden anzeigen“ werden bei der Entwicklung einer Geschäftsfunktion festgelegt. Danach erscheinen sie hier und können mit einem Datenbereich aktiviert werden.',
    objectColumn: 'Modul',
    operationsColumn: 'Aktionen',
    otherGroup: 'Sonstiges',
    selectObject: 'Alle Aktionen für {{object}}',
    selectGroup: 'Alle Aktionen in {{group}}',
    selectAll: 'Alle Aktionen',
    quickAllHint: 'Aktiviert oder deaktiviert alle konfigurierbaren Aktionen',
    sameAsViewShort: 'Wie „Anzeigen“',
    objectsHint:
      'Mit einer Seite werden auch die Standardaktionen ausgewählt, die sich automatisch aktivieren lassen. Änderungen an den Berechtigungen wirken erst nach dem Speichern. Klicken Sie auf ein Label, um den Datenbereich anzupassen. Gestrichelte Labels übernehmen den Bereich von „Anzeigen“ und ändern sich mit ihm.',
    onlyEnabled: 'Nur aktivierte anzeigen',
    sameAsView: 'Wie „Anzeigen“ ({{scope}})',
    sameAsObjectView: 'Wie „Anzeigen“ bei {{object}} ({{scope}})',
    needsView: 'Erfordert „Anzeigen“ bei {{object}}',
    scopeFor: 'Datenbereich von {{action}}',
    scopeForSlot: '{{action}}: {{scope}}',
    managed: 'Von der Anwendung verwaltet',
    unrestrictedTitle: 'Alle Berechtigungen (uneingeschränkt)',
    unrestrictedDescription:
      'Diese Rolle hat alle Berechtigungen, auch später hinzugefügte. Ihre Berechtigungen sind schreibgeschützt.',
    confirmDisable_one:
      'Wenn Sie {{actions}} deaktivieren, wird auch {{dependents}} deaktiviert, da diese Aktion davon abhängt.',
    confirmDisable_other:
      'Wenn Sie {{actions}} deaktivieren, werden auch {{dependents}} deaktiviert, da diese Aktionen davon abhängen.',
    confirm: 'Deaktivieren',
    confirmDisableTitle: 'Diese Aktionen auch deaktivieren?',
    confirmRisky: '„{{action}}“ ist eine Aktion mit hohem Risiko.',
    confirmRiskyMany:
      'Dadurch werden {{count}} Aktionen mit hohem Risiko aktiviert: {{actions}}.',
    confirmRiskyTitle: 'Aktion mit hohem Risiko aktivieren?',
    confirmRiskyAction: 'Aktivieren',
    dismiss: 'Ausblenden',
    noticeScopeReset_one:
      '{{actions}} ist jetzt auf den Bereich von „Anzeigen“ ({{view}}) begrenzt und wird nicht erweitert, wenn „Anzeigen“ erweitert wird.',
    noticeScopeReset_other:
      '{{actions}} sind jetzt auf den Bereich von „Anzeigen“ ({{view}}) begrenzt und werden nicht erweitert, wenn „Anzeigen“ erweitert wird.',
    noticeAutoEnabled: 'Dafür ebenfalls aktiviert: {{actions}}.',
    noticeStaysOff_one: '{{actions}} bleibt deaktiviert.',
    noticeStaysOff_other: '{{actions}} bleiben deaktiviert.',
    noticeTurnOnFirst_one:
      'Aktivieren Sie zuerst {{actions}}: Diese Aktion wird nie automatisch aktiviert.',
    noticeTurnOnFirst_other:
      'Aktivieren Sie zuerst {{actions}}: Diese Aktionen werden nie automatisch aktiviert.',
    noticeManagedRequirement_one:
      '{{actions}} wird von der Anwendung verwaltet und kann hier nicht aktiviert werden.',
    noticeManagedRequirement_other:
      '{{actions}} werden von der Anwendung verwaltet und können hier nicht aktiviert werden.',
    noticeManagedDependent_one:
      'Es wurde nichts deaktiviert: {{actions}} wird von der Anwendung verwaltet und hängt davon ab.',
    noticeManagedDependent_other:
      'Es wurde nichts deaktiviert: {{actions}} werden von der Anwendung verwaltet und hängen davon ab.',
    opensEmpty: 'Seite bleibt leer',
    defaultsAdded: 'Mit Standardbereich ebenfalls erlaubt: {{actions}}.',
    adjustOperations: 'Aktionen anpassen',
    usedOn: 'Verwendet auf: {{pages}}',
    notOnPage: 'Auf keiner Seite verwendet',
    missingPage:
      'Diese Rolle kann {{pages}} nicht öffnen: Diese Aktionen funktionieren nur über andere Seiten oder die API.',
    sensitive: 'Sensibel',
    highRisk: 'Hohes Risiko',
    settingsPageColumn: 'Modul',
    settingsEntryColumn: 'Seite öffnen',
    settingsActionsColumn: 'Aktionen',
    enterPage: 'Seite öffnen',
    searchSettings: 'Einstellungsseiten oder Aktionen suchen',
    settingsVisible: 'Diese Rolle sieht in den Systemeinstellungen: {{pages}}.',
    settingsNoneVisible:
      'Diese Rolle sieht keine Seiten in den Systemeinstellungen. Aktivieren Sie „Seite öffnen“, um eine anzuzeigen.',
    settingsPagesOpen: '{{visible}} / {{total}} Seiten offen',
    publicPage: 'Für alle',
    searchPages: 'Seiten suchen',
    onlyChecked: 'Nur ausgewählte',
    noMatchingPages: 'Keine passenden Seiten',
    toggleGroup: '{{group}} ein- oder ausblenden',
    usedOnLabel: 'Verwendet auf',
    pageOpens: 'Diese Rolle kann die Seite öffnen',
    pageClosed: 'Diese Rolle kann die Seite nicht öffnen',
    humanOnly: 'Nur Personen',
    lapsed: 'Ungültig',
    quoted: '„{{text}}“',
    filterAll: 'Alle',
    filterEnabled: 'Aktiviert',
    filterRisky: 'Hohes Risiko / sensibel',
    filterWarnings: 'Warnungen',
    searchTab: 'In diesem Tab suchen',
    undo: 'Rückgängig',
    showIds: 'Berechtigungs-IDs anzeigen',
    noSettingsPageEntry: 'Keine eigene Seite',
    pageNotOpen:
      'Aktionen sind aktiviert, aber diese Rolle kann die Seite nicht öffnen.',
    openPage: 'Seitenzugriff erlauben',
    pageMissingView:
      'Die Rolle kann die Seite öffnen, darf ihre Inhalte aber nicht anzeigen. Die Seite bleibt leer.',
    noPageNeeded: 'Keine Seite erforderlich',
    turnedOff: 'Deaktiviert: {{actions}}.',
    turnedOffWith:
      'Deaktiviert: {{actions}}. Davon abhängig und ebenfalls deaktiviert: {{dependents}}.',
    lapsedHeading: 'Nicht mehr verfügbar',
    lapsedHint:
      'Diese Berechtigungen beziehen sich auf Aktionen, die die Anwendung nicht mehr bereitstellt. Sie sind wirkungslos; entfernen Sie sie, um die Rolle aufzuräumen.',
    removeLapsed: 'Entfernen',
  },
};

export default settings;
