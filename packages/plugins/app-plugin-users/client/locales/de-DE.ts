import auditLabels from '../../locales/de-DE.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'Mein Konto',
    myDepartment: 'Meine Abteilung',
    nonProtected: 'Ungeschützte Konten ohne Führungskräfte',
  },
  actions: {
    close: 'Schließen',
    done: 'Fertig',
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
    sortDescending: 'Abst.',
    toggleColumns: 'Spalten ein-/ausblenden',
    view: 'Ansicht',
  },
  formFeedback: {
    required: 'Füllen Sie dieses Feld aus.',
    invalidValue: 'Überprüfen Sie diesen Wert.',
    denied:
      'Mit Ihren aktuellen Berechtigungen können Sie dieses Formular nicht absenden. Ihre Eingaben bleiben erhalten.',
    failed:
      'Speichern nicht möglich. Ihre Eingaben bleiben erhalten. Versuchen Sie es erneut.',
    field:
      'Dieser Wert wurde abgelehnt. Prüfen Sie ihn und versuchen Sie es erneut.',
    invalid: 'Prüfen Sie die markierten Felder und versuchen Sie es erneut.',
    network:
      'Keine Verbindung. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut. Ihre Eingaben bleiben erhalten.',
  },
  listFeedback: {
    clear: 'Filter zurücksetzen',
    loading: 'Wird geladen',
    refreshFailed:
      'Aktualisierung fehlgeschlagen; frühere Daten werden angezeigt',
    retry: 'Erneut versuchen',
    retrying: 'Erneuter Versuch…',
    signIn: 'Anmelden',
    forbidden: 'Zugriff verweigert',
    unauthenticated: 'Sitzung abgelaufen',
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
  management: {
    noMatch: 'Kein Benutzer entspricht der Suche oder den Filtern.',
    loadFailed: 'Benutzer konnten nicht geladen werden',
    outcomeRetryRefused:
      'Der erneute Versuch, zuletzt zu speichern, wurde aus dem unten genannten Grund abgelehnt. Ob das frühere Speichern erfolgreich war, ist daher weiterhin unbekannt. Prüfen Sie zuerst die Benutzerliste. Wenn der Eintrag dort fehlt, wählen Sie „Nicht gespeichert, weiter“, um das Formular zu bearbeiten und erneut zu speichern.',
    assignRoleRequired:
      'Beim Anlegen eines Benutzers werden auch seine Rollen festgelegt, und Sie dürfen keine Rollen zuweisen. Bitten Sie einen Administrator um diese Berechtigung.',
    createdAt: 'Erstellt',
    delete: 'Löschen',
    deleteHint:
      'Das Konto wird entfernt und kann sich nicht mehr anmelden. Dies kann nicht rückgängig gemacht werden.',
    deleteTitle: 'Benutzer „{{name}}“ löschen?',
    edit: 'Bearbeiten',
    hidePassword: 'Passwort verbergen',
    moreRoles: '+{{count}}',
    newPassword: 'Neues Passwort',
    noRoleDefaultAccess:
      'Keine Rollen ausgewählt. Dieser Benutzer behält den Zugriff, den jeder angemeldete Benutzer hat.',
    passwordHint: '{{min}} bis {{max}} Zeichen.',
    refresh: 'Aktualisieren',
    resetPassword: 'Passwort zurücksetzen',
    resetPasswordRetry:
      'Der letzte Versuch wurde nicht abgeschlossen. Bestätigen Sie, um dasselbe Passwort erneut zu senden.',
    resetPasswordHint:
      'Legen Sie ein neues Passwort fest und teilen Sie es dem Benutzer sicher mit. Das aktuelle Passwort funktioniert dann nicht mehr.',
    resetPasswordTitle: 'Passwort von „{{name}}“ zurücksetzen?',
    showPassword: 'Passwort anzeigen',
    errors: {
      roleScopeRequired:
        'Wählen Sie für jeden erforderlichen Rollenbereich eine Rolle.',
      invalidRoleScopeValue:
        'Eine der ausgewählten Rollen kann hier nicht vergeben werden. Laden Sie die Seite neu und wählen Sie erneut.',
      roleScopeNotFound:
        'Ein Rollenbereich existiert nicht mehr. Laden Sie die Seite neu und versuchen Sie es erneut.',
      deletionNotConfigured:
        'Diese Anwendung unterstützt das Löschen von Benutzern nicht. Deaktivieren Sie das Konto stattdessen.',
      emailConflict:
        'Diese E-Mail-Adresse wird bereits von einem anderen Konto verwendet.',
      invalidInvitation:
        'Mindestens eine Adresse kann nicht eingeladen werden. Prüfen Sie die Angaben und versuchen Sie es erneut.',
      invitationClosed:
        'Diese Einladung wurde bereits angenommen oder widerrufen. Aktualisieren Sie die Liste.',
      invitationLinkForbidden:
        'Nur die Person, die eingeladen hat, kann den Link abrufen. Senden Sie die Einladung stattdessen erneut per E-Mail.',
      lastAssignment:
        'Dies ist das letzte Konto mit einer Rolle, die immer jemand haben muss. Weisen Sie die Rolle zuerst einem anderen Konto zu.',
      precondition:
        'Diese Aktion ist im aktuellen Zustand des Kontos nicht erlaubt.',
      protectedRole:
        'Diese Rolle ist geschützt und kann hier nicht zugewiesen oder entfernt werden.',
      selfDelete: 'Sie können Ihr eigenes Konto nicht löschen.',
      serviceAccountPassword:
        'Ein Dienstkonto hat kein Passwort; es meldet sich nur mit API-Schlüsseln an.',
      invalidUsername:
        'Dieser Benutzername erfüllt die Regeln nicht: 3–30 Zeichen, nur englische Buchstaben, Ziffern, Unterstriche (_) und Punkte (.).',
      usernameCharacters:
        'Ein Benutzername darf nur englische Buchstaben, Ziffern, Unterstriche (_) und Punkte (.) enthalten, ohne Leerzeichen, Bindestriche oder andere Zeichen.',
      usernameLength: 'Ein Benutzername muss 3 bis 30 Zeichen lang sein.',
      usernameConflict:
        'Dieser Benutzername wird bereits von einem anderen Konto verwendet.',
    },
    actions: 'Aktionen',
    actionsFor: 'Aktionen für {{name}}',
    all: 'Alle Status',
    allRoles: 'Alle Rollen',
    assignedRoles: 'Zugewiesene Rollen',
    backToSource: 'Zur vorherigen Seite zurückkehren',
    cancel: 'Abbrechen',
    confirm: 'Bestätigen',
    conflict:
      'Die Anfrage steht im Konflikt mit den aktuellen Daten. Prüfen Sie den neuesten Datensatz, bevor Sie es erneut versuchen.',
    create: 'Erstellen',
    created: 'Benutzer „{{name}}“ erstellt',
    denied: 'Sie haben keinen Zugriff. Wenden Sie sich an einen Administrator.',
    disable: 'Deaktivieren',
    disableHint:
      'Dieser Benutzer kann sich nicht mehr anmelden, und bestehende Sitzungen werden beendet.',
    disableTitle: 'Benutzer „{{name}}“ deaktivieren?',
    disabled: 'Deaktiviert',
    discardHint: 'Nicht gespeicherte Änderungen gehen verloren.',
    discardTitle: 'Änderungen verwerfen?',
    keepEditing: 'Weiter bearbeiten',
    discardChanges: 'Änderungen verwerfen',
    editUser: 'Benutzer bearbeiten',
    userDetails: 'Benutzerdetails',
    close: 'Schließen',
    email: 'E-Mail',
    enable: 'Aktivieren',
    enableHint: 'Dieser Benutzer kann sich wieder anmelden.',
    enableTitle: 'Benutzer „{{name}}“ aktivieren?',
    enabled: 'Aktiviert',
    failed:
      'Die Anfrage konnte nicht abgeschlossen werden. Versuchen Sie es erneut.',
    identityConflict:
      'Diese E-Mail-Adresse oder dieser Benutzername wird bereits verwendet.',
    invalidEmail: 'Geben Sie eine gültige E-Mail-Adresse ein',
    invalidRequest:
      'Einige Werte sind ungültig. Prüfen Sie Ihre Eingaben oder Filter und versuchen Sie es erneut.',
    listChanged: 'Die Liste hat sich geändert. Versuchen Sie es erneut.',
    loading: 'Wird geladen',
    missing: 'Dieser Datensatz existiert nicht oder wurde gelöscht.',
    name: 'Name',
    newUser: 'Neuer Benutzer',
    noAssignedRoles: 'Keine zugewiesenen Rollen',
    noRoleAccess:
      'Dieser Benutzer kann sich weiterhin anmelden und die Grundfunktionen des Kontos nutzen. Rollen gewähren keinen geschäftlichen Zugriff.',
    noRolesFound: 'Keine Rollen gefunden.',
    password: 'Anfangspasswort',
    passwordPolicy:
      'Das Passwort entspricht nicht der aktuellen Passwortrichtlinie.',
    required: 'Füllen Sie dieses Feld aus',
    retry: 'Erneut versuchen',
    revokeHint:
      'Dieses Konto wird in allen Browsern und auf allen Geräten abgemeldet. Der Benutzer muss sich erneut anmelden, um weiterzuarbeiten.',
    revokeRoleHint:
      'Der durch die aufgeführten Rollen gewährte Zugriff wird entfernt.',
    revokeRoleTitle: 'Rollen von „{{name}}“ entziehen?',
    revokeSessions: 'Sitzungen widerrufen',
    revokeTitle: 'Sitzungen von „{{name}}“ widerrufen?',
    roleFilter: 'Nach Rolle filtern',
    roleFilterIncomplete:
      'Wählen Sie sowohl einen Rollenbereich als auch eine Rolle aus oder setzen Sie die Filter zurück.',
    save: 'Speichern',
    saved: '„{{name}}“ gespeichert',
    saving: 'Wird gespeichert…',
    searchRoles: 'Rollen suchen',
    selectRoles: 'Rollen auswählen',
    sessionEnded: 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.',
    signInAgain: 'Erneut anmelden',
    status: 'Status',
    total_one: '{{count}} Benutzer',
    total_other: '{{count}} Benutzer',
    userActionSaved: {
      resetPassword: 'Passwort von „{{name}}“ zurückgesetzt',
      delete: 'Benutzer „{{name}}“ gelöscht',
      disable: 'Benutzer „{{name}}“ deaktiviert',
      enable: 'Benutzer „{{name}}“ aktiviert',
      revokeSessions: 'Aktive Sitzungen von „{{name}}“ widerrufen',
    },
    userSearch: 'Namen, Benutzernamen oder E-Mail-Adressen suchen',
    clearSearch: 'Suche löschen',
    outcomeUnresolved:
      'Das Ergebnis eines früheren Speicherns in diesem Formular ist unbekannt, und die Eingaben sind nicht mehr vorhanden. Prüfen Sie zuerst in der Benutzerliste, ob gespeichert wurde. Falls nicht, wählen Sie „Nicht gespeichert, weiter“, um das Formular neu auszufüllen.',
    outcomeNotSaved: 'Nicht gespeichert, weiter',
    username: 'Benutzername',
    usernameHint:
      '3–30 Zeichen: nur englische Buchstaben, Ziffern, Unterstriche (_) und Punkte (.).',
    outcomeUnknown:
      'Das Ergebnis des letzten Speicherns ist unbekannt; Ihre Eingaben bleiben erhalten. Versuchen Sie es erneut, um denselben Inhalt noch einmal zu senden, oder prüfen Sie in der Benutzerliste, ob gespeichert wurde.',
    users: 'Benutzer',
    usersDescription: 'Konten, Zugriffe und aktive Sitzungen verwalten.',
  },
  invitations: {
    tooManyEmails: 'Laden Sie höchstens {{max}} Adressen auf einmal ein.',
    assignRoleRequired:
      'Neue Konten benötigen eine Rolle, und Sie haben keine Berechtigung, Rollen zuzuweisen. Bitten Sie einen Administrator um diese Berechtigung.',
    actionFailed: 'Die Einladung konnte nicht aktualisiert werden',
    actionsFor: 'Aktionen für die Einladung an {{email}}',
    copyLink: 'Link kopieren',
    copyManually:
      'Automatisches Kopieren nicht möglich. Der Link ist markiert; kopieren Sie ihn selbst.',
    done: 'Fertig',
    emails: 'E-Mail-Adressen',
    emailsPlaceholder: 'Eine pro Zeile oder durch Kommas getrennt',
    emailsRequired: 'Geben Sie mindestens eine E-Mail-Adresse ein.',
    expired: 'Abgelaufen',
    expiredAt: 'Abgelaufen am {{date}}',
    expiresAt: 'Läuft ab am {{date}}',
    invalidEmails: 'Ungültige E-Mail-Adressen: {{emails}}',
    invite: 'Benutzer einladen',
    inviteHint:
      'Jede Adresse erhält eine Einladung, ein Konto anzulegen. Adressen mit bestehendem Konto werden übersprungen.',
    inviteTitle: 'Benutzer einladen',
    invitedBy: 'Eingeladen von {{name}}',
    inviting: 'Wird eingeladen…',
    loadingRoles: 'Rollen für die Einladung werden geladen…',
    linkCopied: 'Link kopiert',
    linkFor: 'Einladungslink für {{email}}',
    linkHint:
      'Dieser neue Link ersetzt den bisherigen, der nicht mehr funktioniert.',
    linkTitle: 'Einladungslink für {{email}}',
    newLink: 'Neuen Link kopieren',
    notSent:
      'Die Einladungs-E-Mail an {{email}} konnte nicht gesendet werden. Versuchen Sie es später erneut.',
    outcome: {
      emailSent: 'Einladungs-E-Mail gesendet.',
      existingUser: 'Hat bereits ein Konto; keine Einladung erstellt.',
      linkOnly:
        'Keine E-Mail gesendet. Kopieren Sie den Link und teilen Sie ihn mit dieser Person.',
    },
    pending: 'Ausstehend',
    resend: 'E-Mail erneut senden',
    resent: 'Einladung an {{email}} erneut gesendet',
    results: 'Einladungsergebnisse',
    resultsHint: 'Ergebnis für jede Adresse:',
    revoke: 'Widerrufen',
    revokeHint:
      'Der Link funktioniert dann nicht mehr. Sie können diese Adresse später erneut einladen.',
    revokeTitle: 'Einladung an {{email}} widerrufen?',
    revoked: 'Einladung an {{email}} widerrufen',
    send: 'Einladungen senden',
    title: 'Einladungen ({{count}})',
  },
  page: {
    roles: 'Rollen',
    loading: 'Wird geladen',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Benutzer',
      category: 'Konten',
      name: 'Benutzereinladung',
      trigger:
        'Ein Administrator lädt jemanden ein oder sendet eine Einladung erneut, wobei E-Mail ausgewählt ist.',
      recipients:
        'Die eingeladene Person, an die für sie eingegebene E-Mail-Adresse.',
      businessRule:
        'Wird jedes Mal gesendet, wenn eine Einladung mit ausgewählter E-Mail erstellt oder erneut gesendet wird. Es gibt keinen eigenen Schalter zum Ausschalten.',
      languagePolicy:
        'In einer einzigen Sprache verfasst, die beim Einladen festgelegt wird: die Oberflächensprache der einladenden Person, sofern keine andere gewählt wird. Beim erneuten Senden bleibt sie gleich. Gibt es für diese Sprache keinen E-Mail-Text, verwendet die E-Mail die Standardsprache der Anwendung und Englisch.',
      channel: 'Absender der Einladungs-E-Mail',
      variables: {
        app: 'Name der Anwendung',
        inviter: 'Name der Person, die die Einladung gesendet hat',
        items: 'Rollen oder Zugriffe, die die Einladung gewährt',
        date: 'Wann die Einladung abläuft, in der Sprache der E-Mail und in UTC',
        url: 'Link zum Annehmen der Einladung; die Vorschau verwendet einen erfundenen Link',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed:
      'Einige ausgewählte Personen konnten nicht geladen werden.',
    types: {
      users: 'Bestimmte Benutzer',
      role: 'Benutzer mit einer Rolle',
    },
    conditions: 'Ausgewählte Personen',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'Noch keine Personen ausgewählt. Wählen Sie bestimmte Benutzer oder fügen Sie Personen nach Rolle, Abteilung usw. hinzu.',
    addCondition: 'Personen hinzufügen',
    anyCondition:
      'Alle folgenden Personen werden einbezogen; wer mehrfach vorkommt, zählt einmal.',
    reorder: '{{label}} verschieben',
    remove: '{{label}} entfernen',
    unknownType:
      'Die Auswahlart „{{type}}“ ist in dieser Anwendung nicht verfügbar. Entfernen Sie den Eintrag oder installieren Sie das Plugin, das sie bereitstellt.',
    preview: 'Benutzer anzeigen',
    previewing: 'Wird angezeigt…',
    previewResult: 'Vorschauergebnis',
    subject: 'der betreffenden Person',
    previewFor: 'Vorschau für',
    previewForPlaceholder: 'Personen nach Name suchen',
    trace: {
      title: 'So wurden sie ermittelt',
      separator: ', ',
      more: 'und {{count}} weitere',
      nobody: 'niemand',
      withheld:
        'Sie dürfen die Personen und Abteilungen dieses Eintrags nicht sehen.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      'Ein Eintrag konnte nicht aufgelöst werden. Korrigieren Sie den markierten Eintrag und zeigen Sie die Vorschau erneut an.',
    resolvedCount_one: '{{count}} Benutzer',
    resolvedCount_other: '{{count}} Benutzer',
    andMore_one: 'und {{count}} weitere',
    andMore_other: 'und {{count}} weitere',
    searchUsers: 'Benutzer nach Namen suchen',
    searchUsersFor: 'Benutzer für {{label}} suchen',
    unavailableUser: 'Nicht verfügbarer Benutzer',
    loading: 'Wird geladen…',
    searching: 'Suche läuft…',
    loadMore: 'Mehr laden ({{shown}} von {{total}})',
    noUsersFound: 'Keine Benutzer gefunden',
    loadUsersFailed: 'Benutzer konnten nicht geladen werden.',
    searchRoles: 'Rollen suchen',
    searchRolesFor: 'Rollen für {{label}} suchen',
    roleScopeFor: 'Rollentyp für {{label}}',
    multipleRoles: 'Mehrere Rollen',
    noRolesFound: 'Keine Rollen gefunden',
    loadRolesFailed: 'Rollen konnten nicht geladen werden.',
    missingRole: 'Gelöschte Rolle: {{role}}',
    missingRoleScope: 'Der Rollentyp „{{scope}}“ existiert nicht mehr.',
    invalidCondition:
      'Die gespeicherten Einstellungen dieses Eintrags sind ungültig. Setzen Sie ihn zurück oder entfernen Sie ihn.',
    resetCondition: 'Eintrag zurücksetzen',
    errors: {
      incomplete: 'Vervollständigen oder entfernen Sie diesen Eintrag.',
      unavailable: 'Diese Auswahlart ist hier nicht verfügbar.',
      typeNotFound: 'Diese Auswahlart ist auf dem Server nicht verfügbar.',
      subjectRequired:
        'Dieser Eintrag hängt von der Person ab, für die er ermittelt wird, und es ist niemand ausgewählt.',
      referenceNotFound:
        'Etwas, worauf sich dieser Eintrag bezieht, existiert nicht mehr, etwa eine gelöschte Rolle. Ändern oder entfernen Sie ihn.',
      invalidParams: 'Dieser Eintrag ist unvollständig oder ungültig.',
      previewFailed:
        'Die Benutzer konnten nicht angezeigt werden. Versuchen Sie es erneut.',
      previewForbidden:
        'Für die Vorschau der Benutzer ist die Berechtigung zum Anzeigen von Benutzern erforderlich.',
      previewForForbidden:
        'Eine Vorschau für andere erfordert die Berechtigung, diesen Benutzer zu bearbeiten.',
      previewSubjectMissing:
        'Dieser Benutzer existiert nicht mehr. Wählen Sie eine andere Person.',
    },
  },
  accept: {
    passwordTooLong: 'Das Passwort darf höchstens {{max}} Zeichen haben.',
    signInFailed:
      'Ihr Konto wurde erstellt, aber die Anmeldung ist fehlgeschlagen.',
    summarySeparator: ', ',
    title: 'Einladung annehmen',
    language: 'Sprache',
    description: '{{inviter}} hat Sie eingeladen.',
    summary: 'Sie treten außerdem bei: {{items}}',
    loading: 'Die Einladung wird geladen…',
    email: 'E-Mail',
    name: 'Name',
    username: 'Benutzername (optional)',
    outcomeUnknown:
      'Wir konnten nicht bestätigen, ob Ihr Konto erstellt wurde. Ihre Eingaben bleiben erhalten. Versuchen Sie es erneut, um dieselben Angaben noch einmal zu senden; dabei entsteht nie ein zweites Konto.',
    usernameHint:
      'Sie können sich mit diesem Benutzernamen anmelden. 3–30 Zeichen: nur englische Buchstaben, Ziffern, Unterstriche (_) und Punkte (.).',
    password: 'Passwort',
    nameRequired: 'Geben Sie Ihren Namen ein.',
    passwordTooShort: 'Das Passwort muss mindestens {{min}} Zeichen haben.',
    submit: 'Konto erstellen und beitreten',
    join: 'Einladung annehmen',
    submitting: 'Wird beigetreten…',
    signedIn:
      'Sie sind als {{name}} angemeldet. Melden Sie sich ab, um diese Einladung mit einem neuen Konto anzunehmen.',
    signOut: 'Abmelden',
    signOutFailed: 'Abmeldung konnte nicht durchgeführt werden.',
    existingAccount:
      'Für diese Adresse gibt es bereits ein Konto. Melden Sie sich damit an, um fortzufahren.',
    alreadyHaveAccount: 'Sie haben bereits ein Konto? Anmelden',
    goToLogin: 'Zur Anmeldung',
    signOutAndSignIn: 'Abmelden und zur Anmeldung',
    verifyEmail:
      'Ihr Konto wurde erstellt. Eine Bestätigungs-E-Mail wurde an {{email}} gesendet. Öffnen Sie den Link darin und melden Sie sich dann an.',
    resendVerification: 'Bestätigungs-E-Mail erneut senden',
    verificationResent:
      'Die Bestätigungs-E-Mail wurde erneut an {{email}} gesendet. Öffnen Sie den Link darin und melden Sie sich dann an.',
    accountCreated:
      'Ihr Konto wurde erstellt. Melden Sie sich an, um fortzufahren.',
    errors: {
      notFound: 'Dieser Einladungslink ist ungültig.',
      expired: 'Diese Einladung ist abgelaufen. Fordern Sie eine neue an.',
      accepted: 'Diese Einladung wurde bereits angenommen.',
      revoked: 'Diese Einladung wurde widerrufen.',
      password: 'Das Passwort entspricht nicht den Anforderungen.',
      usernameConflict:
        'Dieser Name wird bereits als Benutzername oder E-Mail-Adresse verwendet. Wählen Sie einen anderen.',
      accountConflict:
        'Ein Konto mit dieser Adresse kann nicht erstellt werden.',
      failed: 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
    },
  },
};

export default deDE;
