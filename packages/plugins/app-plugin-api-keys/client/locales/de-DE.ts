import auditLabels from '../../locales/de-DE.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: 'Ablaufender API-Schlüssel',
    idle: 'Inaktiver API-Schlüssel',
    expiring: 'Ein Schlüssel läuft bald ab.',
    disabling: 'Ein inaktiver Schlüssel wird bald deaktiviert.',
    owner: 'Inhaber des Schlüssels.',
    rule: 'Der Inhaber erhält immer eine Erinnerung in der App.',
    language: 'Verwendet die bevorzugte Sprache des Inhabers.',
    name: 'Schlüsselname',
    date: 'Ablaufdatum',
    disable: 'Deaktivierungsdatum',
  },
  navigation: {
    personal: 'Persönliche API-Schlüssel',
    system: 'API-Schlüssel',
  },
  permissions: {
    apiKeys: 'API-Schlüssel',
    personalApiKeys: 'Persönliche API-Schlüssel',
    read: 'Schlüssel anzeigen',
    readDescription:
      'Systemschlüssel, Mitgliederschlüssel und Schlüsselregeln anzeigen',
    manage: 'Schlüssel verwalten',
    manageDescription:
      'Systemschlüssel verwalten, Mitgliederschlüssel widerrufen und Regeln bearbeiten',
    create: 'Persönliche Schlüssel erstellen',
    createDescription:
      'Mitgliedern erlauben, eigene persönliche API-Schlüssel zu erstellen',
  },
  templates: {
    readOnly: 'Nur lesen',
  },
  common: {
    sameAsMe: 'Wie ich',
    custom: 'Benutzerdefiniert',
    never: 'Läuft nie ab',
    neverUsed: 'Nie verwendet',
    expired: 'Abgelaufen',
    disabled: 'Deaktiviert',
    daysLeft_one: 'Noch {{count}} Tag',
    daysLeft_other: 'Noch {{count}} Tage',
    expiresSoon_one: 'Läuft in {{count}} Tag ab',
    expiresSoon_other: 'Läuft in {{count}} Tagen ab',
    createdOn: 'Erstellt am {{date}}',
    permissionsCount_one: '{{count}} Berechtigung',
    permissionsCount_other: '{{count}} Berechtigungen',
    objectsCount_one: 'für {{count}} Objekt',
    objectsCount_other: 'für {{count}} Objekte',
    recordsLimited_one: '{{count}} ausgewählter Datensatz',
    recordsLimited_other: '{{count}} ausgewählte Datensätze',
    cancel: 'Abbrechen',
    done: 'Fertig',
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyFailed:
      'Kopieren fehlgeschlagen. Markieren Sie den Text und kopieren Sie ihn selbst.',
    loadFailed: 'Laden fehlgeschlagen. Versuchen Sie es erneut.',
    retry: 'Erneut versuchen',
    notFound: 'Dieser Schlüssel existiert nicht oder gehört Ihnen nicht.',
    signedOut: 'Sitzung abgelaufen',
    signedOutHint: 'Melden Sie sich erneut an, um diese Schlüssel zu sehen.',
    forbidden: 'Zugriff verweigert',
    forbiddenHint:
      'Sie haben keine Berechtigung, diese Schlüssel anzuzeigen. Wenden Sie sich an einen Administrator.',
  },
  personal: {
    title: 'Persönliche API-Schlüssel',
    description:
      'Ein persönlicher Schlüssel handelt in Ihrem Namen und hat nie mehr Berechtigungen als Sie. Er funktioniert nicht mehr, sobald Sie das Team verlassen oder Ihr Konto deaktiviert wird. Verwenden Sie für dauerhafte Integrationen einen Systemschlüssel.',
    myKeys: 'Persönliche Schlüssel',
    count_one: '{{count}} Schlüssel',
    count_other: '{{count}} Schlüssel',
    newKey: 'Neuer persönlicher Schlüssel',
    empty: 'Sie haben noch keine API-Schlüssel',
    emptyCannotCreate: 'Ihre Rolle erlaubt Ihnen nicht, einen zu erstellen.',
    cannotCreate:
      'Ihre Rolle erlaubt Ihnen nicht, Schlüssel zu erstellen. Vorhandene Schlüssel können Sie weiterhin anzeigen und widerrufen.',
    columns: {
      name: 'Name',
      scope: 'Berechtigungen',
      expiry: 'Gültigkeit',
      lastUsed: 'Zuletzt verwendet',
    },
    rotate: 'Rotieren',
    revoke: 'Widerrufen',
    open: 'Öffnen',
    reminderSameAsMe:
      '“{{name}}” — Wer diesen Schlüssel besitzt, kann die API mit allen Ihren aktuellen und künftigen Berechtigungen aufrufen, sich damit aber weder anmelden noch Ihr Konto verwalten. Widerrufen Sie ihn, wenn Sie ihn nicht mehr benötigen.',
    reminderIdle:
      '„{{name}}“ wurde seit {{days}} Tagen nicht verwendet. Widerrufen Sie den Schlüssel, wenn er nicht mehr benötigt wird.',
    revokeTitle: '„{{name}}“ widerrufen?',
    revokeDescription:
      'Alles, was diesen Schlüssel verwendet, funktioniert sofort nicht mehr. Dies kann nicht rückgängig gemacht werden.',
    revoked: 'Schlüssel widerrufen',
    revokeFailed: 'Der Schlüssel konnte nicht widerrufen werden.',
    rotateTitle: '„{{name}}“ rotieren?',
    rotateDescription:
      'Der alte Wert wird sofort ungültig. Name und Berechtigungen bleiben erhalten. Die Gültigkeitsdauer beginnt von vorn und kann sich durch die aktuelle Obergrenze verkürzen.',
    rotateFailed: 'Der Schlüssel konnte nicht rotiert werden.',
    rotated: 'Neuer Wert für „{{name}}“',
    emptyHint:
      'Erstellen Sie einen, um die API aus einem Skript oder Tool in Ihrem Namen aufzurufen.',
  },
  system: {
    title: 'API-Schlüssel',
    refresh: 'Aktualisieren',
    description:
      'Verwalten Sie Systemschlüssel, prüfen Sie Mitgliederschlüssel und legen Sie Schlüsselregeln fest. Verwenden Sie für eigene Aufrufe „Persönliche API-Schlüssel“.',
    descriptionWithLink:
      'Verwalten Sie Systemschlüssel, prüfen Sie Mitgliederschlüssel und legen Sie Schlüsselregeln fest. Für eigene Aufrufe: {{link}}.',
    tabs: {
      system: 'Systemschlüssel',
    },
    personalKeys: 'Persönliche API-Schlüssel',
    more: 'Weitere Aktionen',
    memberReview: 'Mitgliederschlüssel prüfen',
    keyRules: 'Schlüsselregeln',
    newKey: 'Neuer Systemschlüssel',
    search: 'Schlüssel suchen',
    clearSearch: 'Suche löschen',
    empty: 'Noch keine Systemschlüssel',
    columns: {
      status: 'Status',
    },
    ownedBy: 'Verantwortlich: {{name}}',
    noOwner: 'Keine verantwortliche Person',
    managedTag: 'Verwaltet · {{title}}',
    statusEnabled: 'Aktiviert',
    enable: 'Aktivieren',
    disable: 'Deaktivieren',
    enabled: 'Schlüssel aktiviert',
    disabled: 'Schlüssel deaktiviert',
    delete: 'Löschen',
    deleted: 'Schlüssel gelöscht',
    failed: 'Die Änderung konnte nicht gespeichert werden.',
    disableTitle: '„{{name}}“ deaktivieren?',
    disableDescription:
      'Aufrufe mit diesem Schlüssel schlagen sofort fehl, bis er wieder aktiviert wird. Berechtigungen und Änderungsverlauf bleiben erhalten.',
    disableManaged:
      'Aufrufe mit diesem Schlüssel schlagen sofort fehl. {{title}} wird über die Deaktivierung informiert.',
    deleteTitle: '„{{name}}“ löschen?',
    deleteDescription:
      'Der Schlüssel, sein Dienstkonto und seine Berechtigungen werden gelöscht. Alles, was ihn verwendet, funktioniert nicht mehr. Dies kann nicht rückgängig gemacht werden.',
    deleteManaged:
      'Der Schlüssel, sein Dienstkonto und seine Berechtigungen werden gelöscht, und {{title}} wird informiert. Dies kann nicht rückgängig gemacht werden.',
    create: {
      title: 'Neuer Systemschlüssel',
      breadcrumb: 'Neuer Systemschlüssel',
      namePlaceholder: 'Zum Beispiel: ERP-Synchronisierung',
      descriptionPlaceholder: 'Optional: wer den Schlüssel nutzt und wofür',
      owner: 'Verantwortliche Person',
      ownerHint:
        'Erhält die Erinnerung vor dem Ablauf und Hinweise zum Schlüssel. Der Schlüssel handelt nicht in ihrem Namen und funktioniert weiter, wenn sie das Team verlässt.',
      expiryHint:
        'Rotieren Sie den Schlüssel, bevor er abläuft. Dienstkonto und Berechtigungen bleiben dabei erhalten.',
      dataRules:
        'Für Datensätze stehen nur „Alle“ oder „Ausgewählte“ zur Auswahl: Ein Systemschlüssel ist kein Mitglied, daher gibt es für ihn weder „Eigene Datensätze“ noch andere personenbezogene Bereiche. Einschränkungsregeln gelten auch für ihn.',
    },
    created: {
      title: 'Systemschlüssel erstellt',
      identity: 'Eigenes Dienstkonto',
    },
    detail: {
      breadcrumb: 'Systemschlüssel',
      edit: 'Bearbeiten',
      check: 'Berechtigungsprüfung',
      permissions: 'Berechtigungen',
      activity: 'Änderungsverlauf',
      save: 'Speichern',
      saved: 'Berechtigungen gespeichert',
      discard: 'Änderungen verwerfen',
      saveHint:
        'Änderungen gelten sofort nach dem Speichern. Die Berechtigungen vorher und nachher finden Sie im Änderungsverlauf.',
      managed:
        'Verwaltet von {{title}}: Berechtigungen und Rotation werden dort geändert. Hier können Sie den Schlüssel anzeigen, deaktivieren oder löschen.',
      rotateDescription:
        'Der Schlüssel erhält einen neuen Wert, und der alte wird sofort ungültig. Dienstkonto, Name, Berechtigungen und Änderungsverlauf bleiben erhalten.',
    },
    activity: {
      create: 'Erstellt',
      update: 'Bearbeitet',
      permissions: 'Berechtigungen geändert',
      rotate: 'Rotiert',
      disable: 'Deaktiviert',
      enable: 'Aktiviert',
      delete: 'Gelöscht',
      adopt: 'Importiert',
      system: 'System',
      before: 'Vorher',
      after: 'Nachher',
      nothing: 'Nichts',
      showAll: 'Alle Änderungen anzeigen',
      collapse: 'Einklappen',
      more: '+{{count}} weitere',
      summary: '{{before}} vorher · {{after}} nachher',
      addedCount: '+{{count}} hinzugefügt',
      removedCount: '−{{count}} entfernt',
      changedCount: '~{{count}} geändert',
      expiryDays_one: 'Läuft in {{count}} Tag ab',
      expiryDays_other: 'Läuft in {{count}} Tagen ab',
      expiryNever: 'Läuft nie ab',
      initialPermissions: 'Anfängliche Berechtigungen',
      nameChanged: 'Name: {{before}} → {{after}}',
      descriptionChanged: 'Beschreibung: {{before}} → {{after}}',
      ownerAssigned: 'Verantwortliche Person festgelegt',
      ownerRemoved: 'Verantwortliche Person entfernt',
      ownerReassigned: 'Verantwortliche Person geändert',
      rotatedPrefix: 'Neues Schlüsselpräfix:',
      disabledIdle: 'Nach {{days}} Tagen ohne Nutzung automatisch deaktiviert',
    },
    emptyHint:
      'Erstellen Sie einen, damit eine Integration die API ohne das Konto einer Person aufrufen kann.',
  },
  members: {
    hint: 'Hier sehen Sie zu den persönlichen Schlüsseln aller Mitglieder eine Übersicht der Berechtigungen und die letzte Verwendung. Benutzer mit Verwaltungsberechtigung können Schlüssel widerrufen. Die Schlüsselwerte sind verborgen, die Berechtigungen lassen sich nicht ändern.',
    inheritsMember: 'Berechtigungen wie Mitglied',
    search: 'Schlüssel oder Mitglieder suchen',
    filter: 'Anzeigen',
    filters: {
      all: 'Alle',
      sameAsMember: 'Berechtigungen wie Mitglied',
      idle: 'Seit {{count}} Tagen nicht verwendet',
    },
    reset: 'Zurücksetzen',
    columns: {
      member: 'Mitglied',
    },
    empty: 'Noch keine Mitgliederschlüssel',
    previous: 'Zurück',
    next: 'Weiter',
    revokeTitle: '„{{name}}“ von {{member}} widerrufen?',
    revokeDescription:
      'Alles, was diesen Schlüssel verwendet, funktioniert sofort nicht mehr. Auch {{member}} kann ihn nicht wiederherstellen. Dies kann nicht rückgängig gemacht werden.',
    revoked: 'Schlüssel widerrufen',
    emptyHint:
      'Persönliche Schlüssel, die Mitglieder erstellen, erscheinen hier zur Prüfung.',
  },
  rules: {
    newKeysOnly:
      'Die Regeln gelten nur für Schlüssel, die ab jetzt erstellt oder rotiert werden. Vorhandene Schlüssel behalten ihre Gültigkeit.',
    whoMay: 'Zu „Rollen und Berechtigungen“',
    sameAsMe: {
      title: 'Berechtigungen persönlicher Schlüssel',
      description:
        'Wenn aktiviert, können Mitglieder persönliche Schlüssel mit der Einstellung „Wie ich“ erstellen. Wer einen solchen Schlüssel besitzt, kann die API mit allen Berechtigungen des Inhabers aufrufen, sich damit aber weder anmelden noch das Konto verwalten. Wenn deaktiviert, müssen für jeden neuen persönlichen Schlüssel Berechtigungen ausgewählt werden.',
      allow:
        'Mitglieder dürfen Schlüssel mit allen eigenen Berechtigungen erstellen',
    },
    maxDays: {
      title: 'Maximale Gültigkeit persönlicher Schlüssel',
      description:
        'Persönliche Schlüssel mit ausgewählten Berechtigungen können nicht länger gültig sein.',
    },
    defaultDays: {
      title: 'Standardgültigkeit neuer persönlicher Schlüssel',
      description:
        'Diese Gültigkeit ist voreingestellt, wenn ein Mitglied einen Schlüssel erstellt.',
    },
    idle: {
      title: 'Ungenutzte Schlüssel deaktivieren nach',
      description:
        'Gilt für persönliche Schlüssel und Systemschlüssel, die ab jetzt erstellt oder rotiert werden; für ältere gilt weiterhin die bisherige Regel. Inhaber oder verantwortliche Personen werden eine Woche vorher benachrichtigt.',
      off: 'Aus',
    },
    noLimit: 'Unbegrenzt',
    readOnly: 'Nur wer Systemschlüssel verwaltet, kann die Regeln ändern.',
    saved: 'Regeln gespeichert',
    restored: 'Regel wiederhergestellt',
    failed: 'Die Regeln konnten nicht gespeichert werden.',
    allowed: 'erlaubt',
    notAllowed: 'nicht erlaubt',
    sourceLabel: 'Quelle:',
    source: {
      default: 'Standard',
      config: 'config.yml',
      environment: 'Umgebungsvariable',
      store: 'Hier gespeichert',
      code: 'Anwendungscode',
    },
    reason: {
      environment: 'Ändern Sie {{name}}, um diese Regel zu ändern.',
      locked: 'Durch die Bereitstellung gesperrt (config.locked).',
      notWritable:
        'Durch die Bereitstellung festgelegt; ändern Sie die Regel in config.yml.',
    },
    restoreConfig: 'Wert aus config.yml wiederherstellen ({{value}})',
    restoreDefault: 'Standard wiederherstellen ({{value}})',
    storeDisabled:
      'Diese Anwendung speichert im laufenden Betrieb keine Einstellungen (config.store.type: none). Ändern Sie die Regeln in config.yml oder in den Umgebungsvariablen API_KEYS_* und starten Sie die Anwendung neu.',
    shadowed:
      'Gespeichert, aber eine Umgebungsvariable bestimmt weiterhin den Wert: {{names}}.',
    errors: {
      conflict:
        'Jemand anderes hat die Einstellungen zuerst geändert. Die aktuellen Regeln wurden geladen; prüfen Sie sie und speichern Sie erneut.',
      conflictPending:
        'Jemand anderes hat die Einstellungen zuerst geändert, und dieser Server hat die Änderung noch nicht geladen. Ihre Änderungen bleiben erhalten; speichern Sie gleich noch einmal.',
      readOnly:
        'Diese Anwendung kann die Regeln im laufenden Betrieb nicht speichern.',
      locked:
        'Eine Regel, die Sie geändert haben, ist durch die Bereitstellung gesperrt.',
      invalid:
        'Eine Regel liegt außerhalb des zulässigen Bereichs. Prüfen Sie die Werte und speichern Sie erneut.',
      forbidden: 'Sie dürfen die Regeln nicht ändern.',
      failed: 'Die Regeln konnten nicht gespeichert werden.',
    },
    leave: {
      title: 'Ungespeicherte Änderungen verwerfen?',
      description:
        'Ihre Änderungen an den Schlüsselregeln wurden nicht gespeichert.',
      keep: 'Weiter bearbeiten',
      discard: 'Änderungen verwerfen',
    },
  },
  check: {
    systemKey: 'Systemschlüssel',
    personalKey: 'Persönlicher Schlüssel',
    systemIdentity: 'Systemschlüssel',
    search: 'Suchen',
    change: 'Ändern',
    none: 'Nichts gefunden',
    loadMore: 'Mehr laden ({{shown}} von {{total}})',
    loading: 'Wird geladen…',
  },
  create: {
    title: 'Neuer persönlicher Schlüssel',
    breadcrumb: 'Neuer persönlicher Schlüssel',
    name: 'Name',
    namePlaceholder: 'Zum Beispiel: Berichtssynchronisierung',
    description: 'Beschreibung',
    descriptionPlaceholder:
      'Optional: auf welchem Rechner oder in welcher Pipeline er genutzt wird',
    scope: 'Berechtigungen',
    custom: 'Benutzerdefiniert (empfohlen)',
    customHint:
      'Wählen Sie aus Ihren aktuellen Berechtigungen; nach dem Erstellen lassen sie sich nicht mehr ändern. Sensible und risikoreiche Aktionen müssen Sie selbst auswählen.',
    sameAsMe: 'Wie ich',
    highRisk: 'Hohes Risiko',
    sameAsMeHint:
      'Der Schlüssel darf über die API alles, was Ihre Rollen erlauben. Ändern sich Ihre Rollen, ändern sich auch seine Berechtigungen.',
    sameAsMeKeeps:
      'Umfasst alle API-Aktionen, die Ihre Rollen erlauben, auch sensible und risikoreiche. Dabei gelten alle Ihre Datenregeln.',
    sameAsMeNever:
      'Seitenzugriff und die Freigabe von Gerätecodes im Browser sind nicht enthalten.',
    sameAsMeOff:
      'Von der Administration deaktiviert: Für persönliche Schlüssel müssen Berechtigungen ausdrücklich ausgewählt werden. Wenden Sie sich an Ihren Administrator, wenn Sie diese Option benötigen.',
    sameAsMeOffManager:
      'Deaktiviert: Für persönliche Schlüssel müssen Berechtigungen ausdrücklich ausgewählt werden. Zum Aktivieren schalten Sie unter „Systemeinstellungen → API-Schlüssel → Schlüsselregeln“ die Option „Mitglieder dürfen Schlüssel mit allen eigenen Berechtigungen erstellen“ ein.',
    goToKeyRules: 'Zu den Schlüsselregeln',
    sameAsMeWarning:
      'Wer diesen Schlüssel besitzt, kann die API mit allen Ihren aktuellen und künftigen Berechtigungen aufrufen, sich damit aber weder anmelden noch Ihr Konto verwalten. Verwenden Sie ihn nur in vertrauenswürdigen Skripten auf Ihrem eigenen Gerät.',
    expiry: 'Gültigkeitsdauer',
    days_one: '{{count}} Tag',
    days_other: '{{count}} Tage',
    never: 'Unbegrenzt',
    neverDiscouraged: 'Eine unbegrenzte Gültigkeit wird nicht empfohlen.',
    maxDays_one: 'Von der Administration ist höchstens {{count}} Tag erlaubt.',
    maxDays_other:
      'Von der Administration sind höchstens {{count}} Tage erlaubt.',
    template: 'Mit einer Vorlage beginnen…',
    quick: 'Schnelleinstellungen',
    everything: 'Alles, was ich darf',
    readOnly: 'Nur lesen',
    clear: 'Leeren',
    dataRules:
      'Welche Datensätze der Schlüssel letztlich sieht, hängt genau wie bei Ihnen auch von den Datenregeln ab (Standardzugriff, Freigabe- und Einschränkungsregeln).',
    records: 'Datensätze:',
    allRecords: 'Alle',
    selectedRecords_one: '{{count}} ausgewählt',
    selectedRecords_other: '{{count}} ausgewählt',
    noneSelected: 'Noch nichts ausgewählt',
    pickRecords: 'Auf bestimmte Datensätze begrenzen',
    moreRecords: 'Mehr anzeigen',
    searchRecords: 'Suchen',
    noRecords: 'Keine auswählbaren Datensätze',
    useAll: 'Alle Datensätze',
    nothingSelected: 'Wählen Sie mindestens eine Berechtigung aus.',
    pickRequired: 'Wählen Sie die Datensätze für {{name}} aus.',
    submit: 'Schlüssel erstellen',
    submitting: 'Wird erstellt…',
    failed: 'Der Schlüssel konnte nicht erstellt werden.',
    errors: {
      API_KEY_CREATION_FORBIDDEN:
        'Ihre Rolle erlaubt Ihnen nicht, Schlüssel zu erstellen.',
      SAME_AS_ME_DISABLED:
        'Schlüssel mit denselben Berechtigungen wie Sie sind deaktiviert. Wählen Sie aus, was der Schlüssel darf.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'Der Schlüssel hätte mehr Berechtigungen, als Sie derzeit haben. Laden Sie die Seite neu und wählen Sie erneut aus.',
      KEY_ACTION_HUMAN_ONLY:
        'Mindestens eine dieser Aktionen darf nur eine Person ausführen.',
      EXPIRY_REQUIRED: 'Wählen Sie aus, wann der Schlüssel abläuft.',
      INVALID_EXPIRY:
        'Wählen Sie eine Gültigkeit, die Ihr Administrator zulässt.',
      NAME_REQUIRED: 'Geben Sie einen Namen ein.',
      INVALID_NAME:
        'Geben Sie dem Schlüssel einen Namen mit höchstens 100 Zeichen.',
      EMPTY_SCOPE: 'Wählen Sie mindestens eine Berechtigung aus.',
      SYSTEM_KEY_SCOPE:
        'Ein Systemschlüssel steht für kein Mitglied: Geben Sie ihm alle oder ausgewählte Datensätze, keine personenbezogenen Bereiche.',
      INVALID_OWNER:
        'Wählen Sie ein aktives Mitglied als verantwortliche Person aus.',
      SYSTEM_KEY_MANAGED:
        'Dieser Schlüssel wird an anderer Stelle verwaltet. Ändern Sie dort seine Berechtigungen und rotieren Sie ihn dort.',
    },
  },
  created: {
    title: 'Schlüssel erstellt',
    onceOnly:
      'Der Schlüssel wird nur dieses eine Mal angezeigt. Kopieren Sie ihn jetzt: Nach dem Verlassen der Seite können Sie ihn nicht mehr einsehen, nur noch rotieren.',
    secret: 'Schlüssel',
    name: 'Name',
    identity: 'Handelt als',
    you: 'Sie ({{name}})',
    expires: 'Läuft ab',
    example: 'Ausprobieren',
    done: 'Ich habe ihn gespeichert',
  },
  detail: {
    breadcrumb: 'Schlüssel',
    key: 'Schlüssel',
    expires: 'Läuft ab',
    lastUsed: 'Zuletzt verwendet',
    description: 'Beschreibung',
    what: 'Berechtigungen',
    sameAsMe:
      'Dieser Schlüssel darf alle API-Aktionen ausführen, die Ihre Rollen erlauben, auch sensible und risikoreiche sowie später hinzukommende, und unterliegt denselben Datenregeln wie Sie. Seitenzugriff und die Freigabe von Gerätecodes im Browser sind nicht enthalten.',
    lapsed_one:
      '{{count}} Berechtigung ist nicht mehr wirksam: Sie haben sie nicht mehr, daher hat auch der Schlüssel sie verloren. Sobald Sie sie wieder erhalten, gilt sie auch für den Schlüssel.',
    lapsed_other:
      '{{count}} Berechtigungen sind nicht mehr wirksam: Sie haben sie nicht mehr, daher hat auch der Schlüssel sie verloren. Sobald Sie sie wieder erhalten, gelten sie auch für den Schlüssel.',
    fixed:
      'Die Berechtigungen eines persönlichen Schlüssels lassen sich nicht ändern. Wenn er mehr dürfen soll, erstellen Sie einen neuen und widerrufen diesen.',
    records: 'Datensätze: {{records}}',
  },
};

export default deDE;
