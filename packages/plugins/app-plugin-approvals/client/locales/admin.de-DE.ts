import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';
import designerView from './designer-view.de-DE.js';
import environmentPeople from './environment-people.de-DE.js';
import flowView from './flow-view.de-DE.js';
import hookEvents from './hook-events.de-DE.js';
import versionPage from './version-page.de-DE.js';

const adminDeDE: LocaleResource<typeof admin> = {
  flowView,
  designerView,
  environmentPeople,
  versionPage,
  events: hookEvents,
  status: {
    enabled: 'Aktiviert',
    disabled: 'Deaktiviert',
  },
  home: {
    denied: 'Sie können hier noch nichts sehen',
    deniedHint:
      'Bitten Sie einen Administrator um die Berechtigung „Genehmigungsabläufe ansehen“ oder „Alle Anträge ansehen“.',
  },
  list: {
    importFailed:
      'Die neue Version von „{{name}}“ konnte nicht importiert werden',
    stillActive: 'Version {{no}} bleibt aktiv.',
    open: 'Öffnen',
    denied: 'Sie können keine Genehmigungsabläufe sehen',
    deniedHint:
      'Der Tab „Abläufe“ erfordert die Berechtigung „Genehmigungsabläufe ansehen“.',
    flowSwitch: '{{name}} aktivieren',
    all: 'Alle',
    search: 'Nach Name, Schlüssel oder Beschreibung suchen',
    failed: 'Die Genehmigungen konnten nicht geladen werden',
    empty: 'Noch keine Genehmigungen',
    emptyHint:
      'Erstellen Sie eine Genehmigung und aktivieren Sie sie, um Anträge anzunehmen.',
    approval: 'Genehmigung',
    inFlight: 'In Bearbeitung',
    initiators: 'Startberechtigte',
    status: 'Aktueller Status',
    draftVersion: 'V{{no}} Entwurf',
    subtitle:
      'Genehmigungsabläufe gestalten, Versionen verwalten und blockierte Anträge klären',
    version: 'Version',
    unpublishedHint: 'Aktivieren Sie die Genehmigung, um Anträge anzunehmen',
    draftPending_one: '{{count}} Entwurfsversion',
    draftPending_other: '{{count}} Entwurfsversionen',
    publishedSame: 'Erstellt: {{time}}',
    uiBrokenLong:
      'Die benutzerdefinierte Oberfläche konnte nicht geladen werden',
    missingPeopleLong:
      'In V{{no}} fehlen Personen, daher kann sie nicht verwendet werden',
    noInitiators: 'Niemand kann starten',
    noMatches: 'Keine passende Genehmigung',
    clearFilters: 'Filter löschen',
    shown: '{{count}} von {{total}}',
    footer:
      'Öffnen Sie eine Zeile, um den Ablauf zu gestalten. Ein deaktivierter Ablauf kann nicht gestartet werden; laufende Anträge werden bis zum Abschluss fortgesetzt.',
    stats: {
      enabled: 'Aktiviert',
      enabledHint: '{{total}} insgesamt, {{off}} deaktiviert',
      inFlight: 'Laufende Anträge',
      inFlightHint_one: 'In {{count}} Genehmigung',
      inFlightHint_other: 'In {{count}} Genehmigungen',
      drafts: 'Mit Entwürfen',
      draftsHint: 'Hat neben der aktuellen Version bearbeitbare Versionen',
      attention: 'Handlungsbedarf',
      attentionHint:
        'Fehlerhafte Oberfläche, Konflikte, fehlende Personen oder niemand, der starten kann',
    },
    statusFilter: {
      label: 'Status',
      all: 'Jeder Status',
      on: 'Aktiviert',
      off: 'Deaktiviert',
      draft: 'Mit Entwürfen',
      attn: 'Handlungsbedarf',
    },
    sort: {
      label: 'Sortieren',
      default: 'Standardreihenfolge',
      name: 'Name',
      inFlight: 'Meiste laufende Anträge',
      attention: 'Handlungsbedarf zuerst',
      recent: 'Zuletzt aktualisiert',
    },
    menu: {
      label: 'Weitere Aktionen für {{name}}',
      design: 'Ablauf gestalten',
      basic: 'Grundinformationen',
      documents: 'Anträge ansehen',
      versions: 'Versionsverlauf',
    },
  },
  designer: {
    back: 'Zurück zu den Genehmigungen',
    notFound: 'Diese Genehmigung existiert nicht',
    failed: 'Die Genehmigung konnte nicht geladen werden',
    inFlight_one: '{{count}} in Bearbeitung',
    inFlight_other: '{{count}} in Bearbeitung',
  },
  tabs: {
    basic: 'Grundinformationen',
    config: 'Genehmigungskonfiguration',
    display: 'Titel und Zusammenfassung',
    events: 'Ereignisse',
    fields: 'Formularfelder',
    flow: 'Ablaufdesign',
    items: 'Anträge',
    layout: 'Oberflächendesign',
    notifications: 'Benachrichtigungen',
    settings: 'Weitere Einstellungen',
    people: 'Personen',
    permissions: 'Feldberechtigungen',
  },
  settings: {
    navLabel: 'Bereiche für weitere Einstellungen',
    display: 'Beleganzeige',
    notifications: 'Benachrichtigungen',
    print: 'Drucken',
  },
  fieldDesigner: {
    generatedStartForm:
      'Dieses Standardformular wird aus den Formularfeldern und ihren Berechtigungen im Startschritt erzeugt.',
    recordPicker: 'Datensatzauswahl',
    type: 'Feldtyp',
    chooseFile: 'Datei auswählen',
    personPicker: 'Personenauswahl',
    kind: {
      text: 'Einzeiliger Text',
      textarea: 'Mehrzeiliger Text',
      phone: 'Telefonnummer',
      email: 'E-Mail',
      url: 'URL',
      integer: 'Ganzzahl',
      decimal: 'Dezimalzahl',
      money: 'Geldbetrag',
      percent: 'Prozentsatz',
      select: 'Einfachauswahl',
      multiSelect: 'Mehrfachauswahl',
      boolean: 'Ja / Nein',
      date: 'Datum',
      datetime: 'Datum und Uhrzeit',
      time: 'Uhrzeit',
      user: 'Person',
      record: 'Verknüpfter Datensatz',
      subtable: 'Untertabelle',
      file: 'Datei',
      json: 'JSON',
    },
  },
  fields: {
    startForm: 'Startformular',
    optionList: 'Optionen: {{options}}',
    add: 'Feld hinzufügen',
    newField: 'Neues Feld',
    unsaved: 'Nicht gespeichert',
    import: 'Felder aus einer Geschäftstabelle importieren',
    importHint:
      'Kopiert die Felddefinitionen einmalig. Vorhandene Felder behalten ihre Einstellungen.',
    sourceTable: 'Geschäftstabelle',
    chooseTable: 'Tabelle auswählen',
    loadingTables: 'Tabellen werden geladen…',
    copy: 'Felder kopieren',
    delete: 'Löschen',
    deleteName: '{{name}} löschen',
    deleteHint:
      '{{name}} löschen? Die zugehörigen Feldberechtigungen und der Eintrag in der Zusammenfassung werden ebenfalls entfernt. Das Feld wird sonst nirgends verwendet.',
    deleteUsed:
      '{{name}} löschen? Die zugehörigen Feldberechtigungen und der Eintrag in der Zusammenfassung werden ebenfalls entfernt. An diesen Stellen wird das Feld noch verwendet; ändern Sie sie, bevor die Version genutzt werden kann:',
    filterOf: 'Feld {{name}}',
    mayUse: '{{file}} (verwendet es möglicherweise; prüfen Sie den Code)',
    template: {
      title: 'Titelvorlage',
      refKey: 'Referenzschlüssel',
      localizedTitles: 'Titel in einer anderen Sprache',
    },
    empty:
      'Fügen Sie ein Feld hinzu, um festzulegen, was Antragsteller eingeben können.',
    invalidModel: 'Das Feldmodell enthält Validierungsfehler.',
    noNewFields:
      'Die ausgewählte Tabelle hat keine weiteren unterstützten Felder.',
    actions: 'Aktionen',
    permissions: 'Berechtigungen',
    permissionsOf: 'Berechtigungen für {{name}}',
    permissionsMatrix: 'Berechtigungsmatrix',
    defaultFormHint: 'Wählen Sie ein Feld aus, um seine Definition anzusehen.',
    editField: '{{name}} bearbeiten',
    viewField: '{{name}} ansehen',
    customFormFields: 'Alle Felder im Modell ({{count}})',
    editorHint:
      'Legen Sie Datenregeln, Beschriftungen und Anzeige dieses Felds fest.',
    key: 'Feldschlüssel',
    type: 'JSON-Schema-Typ',
    anyType: 'Beliebiger JSON-Typ',
    inferredWidget: 'Automatisch ({{widget}})',
    columns: 'Spalten der Untertabelle',
    columnName: 'Spaltenschlüssel',
    addColumn: 'Spalte hinzufügen',
    enumValues: 'Zulässige Werte (JSON-Array)',
    optionText: 'Beschriftung für {{value}}',
    translations: 'Beschriftungen und Übersetzungen',
    translationFilled: '{{filled}} / {{total}} ausgefüllt',
    badKey:
      'Geben Sie einen eindeutigen Schlüssel mit höchstens 63 Buchstaben, Ziffern und Unterstrichen ein, der mit einem Buchstaben beginnt.',
    badJson:
      'Geben Sie einen gültigen JSON-Standardwert und ein nicht leeres JSON-Array für die zulässigen Werte ein.',
    closeTitle: '{{name}} ohne Speichern schließen?',
    closeHint:
      'Feldeinstellungen werden nicht automatisch, sondern mit „Feld speichern“ gespeichert. Beim Schließen gehen Ihre Änderungen verloren.',
    keepEditing: 'Weiter bearbeiten',
    discard: 'Änderungen verwerfen',
    save: 'Feld speichern',
    constraint: {
      minLength: 'Mindestlänge',
      maxLength: 'Höchstlänge',
      minimum: 'Minimum',
      maximum: 'Maximum',
      minItems: 'Mindestanzahl der Einträge',
      maxItems: 'Höchstanzahl der Einträge',
    },
    title: 'Felder',
    description:
      'Definieren Sie die Felder, die Formulare, Berechtigungen und Antragsdetails gemeinsam verwenden.',
    all_one: 'Alle {{count}}',
    all_other: 'Alle {{count}}',
    toReview_one: 'Zu bestätigen {{count}}',
    toReview_other: 'Zu bestätigen {{count}}',
    toTranslate_one: 'Nicht übersetzt {{count}}',
    toTranslate_other: 'Nicht übersetzt {{count}}',
    reviewHint_one:
      'Name oder Eingabeelement von {{count}} Feld wurde aus dem Schlüssel abgeleitet; bestätigen Sie die Angaben, um sie zu übernehmen.',
    reviewHint_other:
      'Namen oder Eingabeelemente von {{count}} Feldern wurden aus den Schlüsseln abgeleitet; bestätigen Sie die Angaben, um sie zu übernehmen.',
    agent: 'Vom Agent ergänzen lassen',
    agentAsk:
      'Vervollständige die Feldanzeige dieser Genehmigung: Schreibe für die zu bestätigenden oder zu übersetzenden Felder den Namen und die Optionstexte in jeder Sprache und wähle das Eingabeelement passend zur Bedeutung jedes Felds.',
    confirmAll: 'Alle bestätigen',
    review: 'Zu bestätigen',
    missingCount_one: '{{count}} Sprache fehlt',
    missingCount_other: '{{count}} Sprachen fehlen',
    ok: 'Festgelegt',
    none: 'Nicht festgelegt',
    field: 'Feld',
    required: 'Pflichtfeld',
    shownAs: 'Angezeigt als',
    state: 'Status',
    system_one: '{{count}} Systemfeld: {{names}}',
    system_other: '{{count}} Systemfelder: {{names}}',
    footnote:
      'Wählen Sie ein Feld aus, um Anzeige oder Übersetzungen zu bearbeiten.',
    names: 'Namen',
    sourceHint: {
      locale: 'Aus dem Sprachschlüssel {{key}}.',
      collection:
        'Aus dem Feldtitel der Tabelle; ein hier eingegebener Name ersetzt ihn.',
      comment:
        'Aus dem Spaltenkommentar in der Datenbank; ein hier eingegebener Name ersetzt ihn.',
      name: 'Aus dem Feldschlüssel {{name}} abgeleitet; bestätigen oder ändern Sie ihn.',
    },
    source: {
      locale: 'Sprachdatei',
      schema: 'Tabelle',
      comment: 'Spaltenkommentar',
      name: 'Feldname',
    },
    widget: {
      multiSelect: 'Kontrollkästchenliste',
      time: 'Zeitauswahl',
      text: 'Texteingabe',
      textarea: 'Textbereich',
      number: 'Zahleneingabe',
      money: 'Betragseingabe',
      percent: 'Prozenteingabe',
      date: 'Datumsauswahl',
      datetime: 'Datums- und Zeitauswahl',
      select: 'Auswahlliste',
      toggle: 'Schalter',
      phone: 'Telefoneingabe',
      email: 'E-Mail-Eingabe',
      url: 'URL-Eingabe',
      json: 'JSON-Editor',
      file: 'Upload einer Datei',
      files: 'Upload mehrerer Dateien',
      subtable: 'Zeilentabelle',
    },
    widgetHint:
      'Nur Eingabeelemente, die ein Feld vom Typ {{type}} nutzen kann; das erste ist das abgeleitete.',
    decimals: 'Nachkommastellen',
    currency: 'Währung',
    options: 'Optionstexte',
    value: 'Wert',
    optionsHint:
      'Wird unter dem Sprachschlüssel {{key}} gespeichert; Optionen ohne Text zeigen ihren Wert.',
    help: 'Hilfetext',
    helpHint:
      'Erscheint unter dem Eingabefeld, wenn das Feld ausgefüllt werden kann.',
    preview: 'Vorschau',
    restore: 'Ableitung wiederherstellen',
    confirm: 'Bestätigen',
    close: 'Schließen',
  },
  layout: {
    clear: 'Leeren',
    noFields: 'Dieser Schritt zeigt keine Felder.',
    custom: 'Benutzerdefiniert',
    steps: 'Schritte',
  },
  people: {
    none: 'Niemand ausgewählt',
    role: 'Rolle „{{role}}“',
  },
  start: {
    allUsers: 'Alle Benutzer',
    canStartPending: 'Berechtigte Personen werden gezählt…',
    canStart_one: 'Kann jetzt starten: {{count}} Person',
    canStart_other: 'Können jetzt starten: {{count}} Personen',
    draft: 'Entwürfe erlauben',
    draftHint:
      'Antragsteller können einen Entwurf speichern und später einreichen',
    selectedUsers: 'Nur ausgewählte Benutzer',
    submitting: 'Einreichen',
    who: 'Wer starten kann',
  },
  display: {
    addField: 'Feld hinzufügen',
    applicant: 'Antragsteller',
    createdAt: 'Gestartet am',
    defaultTitle: '{{name}} #1',
    example: 'Beispiel:',
    hiddenAt:
      '„{{node}}“ kann „{{field}}“ nicht sehen, daher lässt die Aufgabenzusammenfassung es weg.',
    insert: 'Klicken, um eine Variable einzufügen',
    insertLabel: 'Einfügen:',
    meta: '{{step}}, {{applicant}}',
    noSummary: 'Noch keine Zusammenfassungsfelder',
    notifyTitle: 'Neue Genehmigung: {{name}}',
    numbering: {
      title: 'Antragsnummer',
      hint: 'Jede Genehmigung nummeriert ihre Anträge beim ersten Einreichen. Bleibt das Format leer, wird die Antrags-ID angezeigt.',
      off: 'Nicht festgelegt. Anträge zeigen ihre ID.',
      sequence: 'Laufende Nummer',
      date: { YYYY: 'Jahr', YYYYMM: 'Jahr und Monat', YYYYMMDD: 'Datum' },
      dateHint:
        'Datumsangaben können YYYY oder YY, MM und DD beliebig kombinieren, z. B. {{date}}.',
      reset: {
        year: 'Die laufende Nummer beginnt jedes Jahr wieder bei 1.',
        month: 'Die laufende Nummer beginnt jeden Monat wieder bei 1.',
        day: 'Die laufende Nummer beginnt jeden Tag wieder bei 1.',
        never: 'Die laufende Nummer beginnt nie neu.',
      },
      timeZone: 'Datumsangaben verwenden die Zeitzone {{timeZone}}.',
    },
    originalTitle: 'Ursprünglicher Titel',
    pending: 'Wartet',
    preview: 'Vorschau der Aufgabenliste',
    previewHint:
      'Zeigt, was die Bearbeiter dieses Schritts gemäß ihren Feldberechtigungen sehen',
    publishHint:
      'Titel und Zusammenfassung werden in dieser Version gespeichert.',
    removeSummary: '{{name}} entfernen',
    removeVariable: '{{name}} entfernen',
    sampleApplicant: 'Antragsteller',
    summary: 'Zusammenfassungsfelder (bis zu {{max}})',
    summaryTitle: 'Zusammenfassung',
    title: 'Titelvorlage',
    titleHint:
      'Text und Felder in Reihenfolge. Klicken Sie bei einem Feld auf ×, um es zu entfernen.',
    titleLanguage: 'Sprache des Titels',
    titlePlaceholder: 'Text eingeben',
    titleText: 'Text',
    titleTextAfter: 'Text nach {{name}}',
  },
  basic: {
    entry: 'Starteinstieg',
    entryTitle: 'Genehmigungsdetails und Starteinstieg',
    entryDescription:
      'Verwalten Sie Symbol, Name, Kategorie und Hinweise für Antragstellende im Genehmigungszentrum.',
    readOnly: 'Schreibgeschützt',
    categoryValue: 'Kategorie: {{category}}',
    initiatorsSummary: 'Wer starten kann: {{scope}}',
    initiatorsSummaryWithCount_one:
      'Wer starten kann: {{scope}} ({{count}} Person)',
    initiatorsSummaryWithCount_other:
      'Wer starten kann: {{scope}} ({{count}} Personen)',
    initiatorsSummaryAll: 'Wer starten kann: Alle Benutzer',
    initiatorsSummaryEmpty:
      'Noch niemand berechtigt. Dieser Einstieg ist derzeit für niemanden sichtbar.',
    initiatorsEditInFlow: 'Im Ablaufdesign bearbeiten',
    initiatorsSetInFlow: 'Im Ablaufdesign festlegen',
    initiatorsViewInFlow: 'Im Ablaufdesign ansehen',
    documentDisplay: 'Anzeige der Genehmigung',
    viewProblems: 'Probleme ansehen',
    deleteReferenced:
      'Dieser Ablauf hat Anträge. Sie können ihn deaktivieren, aber nicht löschen.',
    info: 'Grundinformationen',
    infoNote:
      'Name, Symbol, Kategorie und Beschreibung werden in dieser Version gespeichert.',
    applicantGuide: 'Hinweise für Antragsteller',
    applicantGuideNote:
      'Wird unter der Genehmigung auf der Startseite und oben im Antragsformular angezeigt, damit Antragsteller wissen, wann und wie sie sie nutzen.',
    initiatorsTitle: 'Wer starten kann',
    initiatorsDescription:
      'Legen Sie fest, wer diese Genehmigung im Genehmigungscenter einreichen kann.',
    initiatorsEmpty:
      'Noch niemand festgelegt, der starten kann. Niemand kann diese Genehmigung einreichen.',
    collection: 'Tabelle',
    collectionEditable: 'Bis zur Veröffentlichung der ersten Version änderbar.',
    collectionLocked:
      'Eine Version wurde veröffentlicht, daher ist die Tabelle gesperrt. Erstellen Sie eine neue Genehmigung, um eine andere zu verwenden.',
    name: 'Name',
    icon: 'Symbol',
    category: 'Kategorie',
    description: 'Beschreibung',
    unreadable:
      'Die Konfigurationsdatei der Genehmigung (approval.json) kann nicht gelesen werden.',
    status: 'Status',
    statusNote:
      'Die Aktivierung ist unabhängig von Versionen und wirkt sofort.',
    enabled: 'Aktiviert',
    enabledHint:
      'Nach dem Deaktivieren können keine neuen Anträge eingereicht werden; laufende Anträge werden bis zum Abschluss fortgesetzt.',
    enabledNoVersion:
      'Verwenden Sie die geprüfte Version, um Anträge anzunehmen.',
    record: 'Datensatz',
    current: 'Version für neue Anträge',
    versions: 'Versionen',
    inFlight: 'Laufende Anträge',
    danger: 'Exportieren und löschen',
    export: 'Paket exportieren',
    exportDraft: 'Entwurf',
    exportAction: 'Exportieren',
    delete: 'Genehmigung löschen',
    deleteHint:
      'Nur ein Ablauf ohne Anträge kann gelöscht werden; mit Anträgen lässt er sich nur deaktivieren.',
    deleteTitle: 'Diese Genehmigung löschen?',
    changed: 'Im Entwurf geändert',
    categoryPlaceholder: 'Zum Beispiel Finanzen',
    descriptionPlaceholder:
      'Wofür diese Genehmigung dient, angezeigt für die Personen, die sie starten',
    noDescription: 'Keine Beschreibung',
    preview: 'Im Genehmigungscenter unter „Genehmigung starten“',
    previewCategory: 'In der Gruppe „{{category}}“ angezeigt',
    previewUncategorized: 'Ohne Kategorie unter Sonstige angezeigt',
    iconHint:
      'Klicken Sie erneut auf das ausgewählte Symbol, um den Anfangsbuchstaben des Namens zu verwenden.',
    iconUnknown:
      'Das Symbol „{{icon}}“ ist nicht in dieser Liste, daher wird der Anfangsbuchstabe des Namens angezeigt. Wählen Sie ein anderes aus.',
    locked: 'Gesperrt',
    collectionNote: 'Die Tabelle, in der die Anträge gespeichert werden.',
    collectionChange:
      'Beim Wechsel der Tabelle werden die für die bisherige Tabelle festgelegten Feldberechtigungen und Layouts gelöscht.',
    fieldCount_one: '{{count}} Feld',
    fieldCount_other: '{{count}} Felder',
    exportHint:
      'Eine ZIP-Datei mit der Genehmigungsdefinition, ohne die Personen dieser Umgebung.',
    exportCurrent: 'V{{no}} (in Verwendung)',
    deleteBlocked_one:
      'Es gibt {{count}} Antrag, daher ist kein Löschen möglich; deaktivieren Sie die Genehmigung stattdessen.',
    deleteBlocked_other:
      'Es gibt {{count}} Anträge, daher ist kein Löschen möglich; deaktivieren Sie die Genehmigung stattdessen.',
    on: 'Aktiviert',
    off: 'Deaktiviert',
    cannotEnable: 'Nicht aktiviert',
    onHint: 'Benutzer können sie im Genehmigungscenter starten.',
    offHint:
      'Nach dem Deaktivieren können keine neuen Anträge eingereicht werden; laufende Anträge werden bis zum Abschluss fortgesetzt.',
    version: 'Version',
    published: 'Veröffentlicht',
    versionCount_one: '{{count}} Version',
    versionCount_other: '{{count}} Versionen',
    draftPending_one: '{{count}} Änderung',
    draftPending_other: '{{count}} Änderungen',
    draftSame: 'Identisch mit V{{no}}',
    allDocuments: 'Alle ansehen',
    documents: {
      inFlight: 'In Bearbeitung',
      returned: 'Zu überarbeiten',
      finished: 'Abgeschlossen',
    },
    setup: {
      title_one: 'Noch {{count}} Schritt bis zur Freigabe',
      title_other: 'Noch {{count}} Schritte bis zur Freigabe',
      description: 'Danach können Benutzer die Genehmigung starten.',
      collection: 'Tabelle auswählen',
      flow: 'Ablauf gestalten',
      flowDone: 'Keine Probleme',
      flowProblems_one: '{{count}} Problem zu beheben',
      flowProblems_other: '{{count}} Probleme zu beheben',
      initiators: 'Festlegen, wer starten kann',
      initiatorsMissing: 'Noch kann niemand starten',
      publish: 'Diese Version verwenden',
      publishHint: 'Verwenden Sie diese Version, um Anträge anzunehmen',
      go: 'Öffnen',
    },
    deleteConfirm:
      'Alle Entwürfe und ihre Anhänge werden ebenfalls gelöscht. Wenn das Verzeichnis der Genehmigung noch in Git liegt, wird sie beim nächsten Start erneut importiert. Ihre Versionen und Einstellungen werden gelöscht. Geben Sie zur Bestätigung {{key}} ein.',
    deleteTyped: 'Schlüssel der Genehmigung',
    deleted: 'Die Genehmigung wurde gelöscht',
    collectionRefresh: 'Felder aktualisieren',
    collectionStructure:
      'Die Tabelle ist hier schreibgeschützt: Spalten können nicht hinzugefügt, entfernt oder geändert werden. Fügen Sie Felder in der Datenverwaltung hinzu und aktualisieren Sie dann hier die Felder.',
  },
  review: {
    switch: 'Version wechseln',
    conflictBadge: 'Migrierte Konflikte prüfen',
    problemReason: {
      numbering: {
        sequenceMissing:
          'Fügen Sie eine laufende Nummer hinzu, z. B. {{sequence}}.',
        sequenceMultiple:
          'Zeichen {{position}}: „{{token}}“ ist eine zweite laufende Nummer. Nur eine ist erlaubt.',
        yearMissing:
          'Zeichen {{position}}: Zu „{{token}}“ fehlt das Jahr. Fügen Sie YYYY oder YY hinzu.',
        monthMissing:
          'Zeichen {{position}}: „{{token}}“ enthält einen Tag ohne Monat. Fügen Sie MM hinzu.',
        yearMonthMissing:
          'Zeichen {{position}}: „{{token}}“ enthält einen Tag ohne Jahr und Monat. Fügen Sie YYYY oder YY sowie MM hinzu.',
        placeholder:
          'Zeichen {{position}}: „{{token}}“ wird nicht unterstützt. Verwenden Sie eine laufende Nummer wie {{sequence}} oder ein Datum aus YYYY, YY, MM und DD, z. B. {{date}}.',
        tooLong: 'Das Format darf höchstens {{max}} Zeichen lang sein.',
      },
      summaryTooMany:
        'Die Zusammenfassung enthält {{count}} Felder; eine Genehmigungskarte zeigt nur die ersten {{max}}.',
    },
  },
  sections: {
    flows: 'Abläufe',
    documents: 'Anträge',
  },
  documents: {
    tabs: {
      running: 'In Bearbeitung',
      returned: 'Zu überarbeiten',
      finished: 'Abgeschlossen',
      all: 'Alle',
      unassigned: 'Bearbeiter fehlt',
    },
    empty: {
      running: 'Keine laufenden Anträge',
      returned: 'Keine Anträge zu überarbeiten',
      finished: 'Keine abgeschlossenen Anträge',
      all: 'Noch keine Anträge',
    },
    noMatches: 'Keine passenden Anträge',
    noMatchesHint:
      'Keine Treffer in „{{tab}}“. Versuchen Sie es mit „Alle“ oder anderen Suchbegriffen.',
    noMatchesHintAll:
      'Keine Treffer. Versuchen Sie es mit anderen Suchbegriffen oder Filtern.',
    showAll: 'Alle anzeigen',
    search: 'Nach Nummer, Titel oder Antragsteller suchen',
    version: 'Version',
    allVersions: 'Alle Versionen',
    sort: {
      label: 'Reihenfolge',
      waiting: 'Längste Wartezeit',
      submitted: 'Zuletzt eingereicht',
      ended: 'Zuletzt abgeschlossen',
    },
    filters: 'Filter',
    resetFilters: 'Zurücksetzen',
    done: 'Fertig',
    columns: {
      document: 'Antrag',
      applicant: 'Antragsteller',
      where: 'Aktueller Schritt / Bearbeiter',
      result: 'Abgeschlossen',
      waited: 'Wartezeit',
      version: 'Version',
      status: 'Status',
    },
    submittedAt: 'eingereicht: {{time}}',
    submittedBy: '{{name}}, eingereicht: {{time}}',
    endedAt: 'Abgeschlossen: {{time}}',
    returnedNode: 'Beim Antragsteller zur Überarbeitung',
    noAssignee: 'Niemand gefunden',
    footer_one: '{{count}} Antrag; öffnen Sie die Zeile, um ihn zu bearbeiten',
    footer_other:
      '{{count}} Anträge; öffnen Sie eine Zeile, um einen Antrag zu bearbeiten',
    shown: '{{shown}} von {{total}} angezeigt',
    denied: 'Sie können keine Anträge sehen',
    deniedHint:
      'Alle Anträge zu sehen erfordert die Berechtigung „Alle Anträge ansehen“.',
    emptyHint:
      'Wechseln Sie zu „{{tab}}“, um Anträge in anderen Status zu sehen.',
    emptyAllHint: 'Anträge erscheinen hier, sobald jemand einen einreicht.',
  },
  notice: {
    event: 'Ereignis',
    noChannels: 'Keine Kanäle verfügbar',
    loadFailed:
      'Die Benachrichtigungseinstellungen konnten nicht geladen werden.',
    heading: 'Benachrichtigungen der Genehmigung',
    tab: 'Benachrichtigungen',
    language: 'Sprache',
    channels: 'Versandkanäle',
    recipientColumn: 'Empfänger',
    source: 'Text',
    sourceApplication: 'Anwendungsstandard',
    sourceApproval: 'Diese Genehmigung',
    sourceNode: 'Dieser Schritt',
    nodeOverrides_one: '{{count}} Schritt angepasst',
    nodeOverrides_other: '{{count}} Schritte angepasst',
    nodeChannels: 'Dieser Schritt hat eigene Kanaleinstellungen.',
    useApprovalChannels: 'Kanaleinstellungen der Genehmigung verwenden',
    template: 'Benachrichtigungsvorlage',
    customTemplate: 'Angepasst',
    approvalTemplate: 'Vorlage der Genehmigung',
    copyTo: 'In anderen Kanal kopieren',
    builtin: 'Integrierte Vorlage',
    originHint:
      'Die Vorschau nutzt einen Beispiellink. Legen Sie für app.publicOrigin eine öffentliche URL fest, damit E-Mails Links enthalten.',
    pluginTemplate: 'Anwendungsstandard',
    customize: 'Anpassen',
    title: 'Titel',
    body: 'Text',
    restoreDefault: 'Vererbung wiederherstellen',
    variable: 'Variable einfügen',
    variableGroups: {
      document: 'Genehmigung',
      approval: 'Genehmigung und Schritt',
      people: 'Personen und Aktion',
      fields: 'Formularfelder',
    },
    variables: {
      document: {
        url: 'Genehmigungslink',
        id: 'Genehmigungs-ID',
        documentNo: 'Antragsnummer',
        title: 'Titel der Genehmigung',
        refKey: 'Referenzschlüssel',
        status: 'Status der Genehmigung',
      },
      approval: {
        key: 'Schlüssel der Genehmigung',
        name: 'Name der Genehmigung',
      },
      node: {
        key: 'Schrittschlüssel',
        name: 'Schrittname',
      },
      applicant: {
        nickname: 'Name des Antragstellers',
        username: 'Benutzername des Antragstellers',
        email: 'E-Mail des Antragstellers',
      },
      actor: {
        nickname: 'Name der handelnden Person',
        username: 'Benutzername der handelnden Person',
      },
      action: {
        type: 'Aktionstyp',
        comment: 'Kommentar',
      },
    },
    preview: 'Kanalvorschau',
    sampleData: 'Beispieldaten',
    justNow: 'Gerade eben',
    openDocument: 'Genehmigung öffnen',
    recipient: 'An',
    recipientLabel: 'An: {{role}}',
    sampleNode: 'Schritt: {{node}}',
    plainTextEmail: 'E-Mail als reiner Text',
    sampleRef: 'Ref. {{ref}}',
    emailChannelNote: 'Die tatsächliche Darstellung hängt vom E-Mail-Kanal ab',
    sample: 'Beispielantrag',
    samplePerson: 'Alex',
    sampleComment: 'Bitte prüfen Sie die Angaben.',
    invalid: 'Prüfen Sie {{file}} in der Codeansicht.',
    missingTranslation:
      'Noch keine Übersetzung für {{language}}. Empfänger, die {{language}} lesen, erhalten den hier angezeigten Text in {{source}}; bearbeiten Sie ihn, um ihn zu übersetzen.',
    missingTranslationReadOnly:
      'Noch keine Übersetzung für {{language}}. Empfänger, die {{language}} lesen, erhalten den hier angezeigten Text in {{source}}.',
    inheritedFile:
      'Die Standardwerte der Genehmigung übernehmen die Vorlagen der Anwendung.',
    recipients: {
      todo: 'Bearbeiter',
      unassigned: 'Genehmigungsadministratoren',
      cc: 'Person in Kopie',
      approved: 'Antragsteller',
      rejected: 'Antragsteller',
      returned: 'Antragsteller',
      terminated: 'Antragsteller',
    },
    events: {
      todo: 'Neue Aufgabe',
      unassigned: 'Bearbeiter fehlt',
      cc: 'Kopie',
      approved: 'Genehmigt',
      rejected: 'Abgelehnt',
      returned: 'Zur Überarbeitung zurückgegeben',
      terminated: 'Beendet',
    },
    fillInherited: 'Geerbten Text einfügen',
    searchVariables: 'Variablen suchen',
    noMatchingVariables: 'Keine passenden Variablen',
    manageGlobalTemplates: 'Globale Vorlagen verwalten',
    policySection: 'Zustellkanäle',
    modeDefaultTitle: 'Anwendungsstandards verwenden',
    modeDefaultDesc: 'Den Systemstandardkanälen folgen',
    modeCustomTitle: 'Kanäle für diese Genehmigung festlegen',
    modeCustomDesc: 'Kanäle für alle Ereignisse hier wählen',
    modeMuteTitle: 'Alle Benachrichtigungen ausschalten',
    modeMuteDesc: 'Erinnerungen für alle Ereignisse pausieren',
    channelNotConfigured: 'Nicht konfiguriert',
    defaultChannelsHint:
      'Anwendungsstandards (schreibgeschützt). Wechseln Sie zum Ändern zu „Kanäle für diese Genehmigung festlegen“.',
    defaultChannelsReadOnlyHint:
      'Verwendet die Standardkanäle der Anwendung und die globalen Vorlagen. Den Standardtext ändern Sie unter „Globale Vorlagen verwalten“.',
    customChannelsLastHint:
      'Behalten Sie mindestens einen Kanal bei oder wählen Sie „Alle Benachrichtigungen ausschalten“.',
    customChannelsHint:
      'Gilt für alle Ereignisse ohne Kanalüberschreibung; Nachrichtentexte übernehmen weiterhin globale Vorlagen.',
    muteBanner:
      'Alle Benachrichtigungen sind für diese Genehmigung ausgeschaltet. Bearbeiter und Antragsteller müssen das Genehmigungszentrum direkt prüfen.',
    muteSavedRulesHint:
      'Vorhandene benutzerdefinierte Regeln ({{count}}) bleiben erhalten und werden beim erneuten Aktivieren wieder wirksam.',
    muteSavedRulesReadOnlyHint:
      'Vorhandene benutzerdefinierte Regeln ({{count}}) bleiben erhalten, sind aber nicht wirksam.',
    activeEventsHint:
      'Aktive Ereignisse (klicken Sie auf ein Ereignis, um die Standardvorlage anzuzeigen oder eine benutzerdefinierte Regel hinzuzufügen)',
    activeEventsReadOnlyHint:
      'Aktive Ereignisse (klicken Sie auf ein Ereignis, um den globalen Standardtext anzuzeigen)',
    nodeRuleCount: '(+{{count}} Knoten)',
    customRulesSection: 'Benutzerdefinierte Regeln',
    addCustomRule: 'Benutzerdefinierte Regel hinzufügen',
    scopeColumn: 'Geltungsbereich',
    copyColumn: 'Nachrichtentext',
    enabledColumn: 'Aktiviert',
    scopeFlow: 'Gesamte Genehmigung',
    scopeNode: 'Knoten: {{name}}',
    deliveryOff: 'Nicht senden',
    deliveryOverrideBadge: 'Überschrieben',
    deliveryFollowApproval: 'Genehmigung folgen ({{channels}})',
    copyCustomBadge: 'Benutzerdefiniert',
    copyFollowApproval: 'Genehmigungstext folgen',
    copyGlobalDefault: 'Globaler Standard',
    emptyRulesTitle: 'Noch keine benutzerdefinierten Regeln',
    emptyRulesDesc:
      'Alle Ereignisse verwenden die obigen Zustellkanäle und die globalen Standardvorlagen.',
    redundantBadge: 'Entspricht der Standardrichtlinie',
    redundantHint:
      'Sowohl Kanäle als auch Text folgen den Standards. Klicken Sie zum Anpassen auf die Zeile oder',
    redundantReadOnlyHint: 'Sowohl Kanäle als auch Text folgen den Standards.',
    removeRule: 'Regel entfernen',
    ruleRemoved:
      'Benutzerdefinierte Regel entfernt und Standards wiederhergestellt.',
    ruleEnabledToast: 'Benachrichtigungen für {{name}} ({{scope}}) aktiviert.',
    ruleDisabledToast:
      'Benachrichtigungen für {{name}} ({{scope}}) deaktiviert.',
    ruleEnabledRedundantToast:
      '{{name}} aktiviert. Entspricht nun den Standardeinstellungen; klicken Sie auf die Zeile zum Anpassen oder Entfernen.',
    previewBanner:
      'Noch nicht angepasst. Verwendet die obigen Kanäle ({{channels}}) und die globale Anwendungsvorlage.',
    previewReadOnlyBanner:
      'Versand über {{channels}} mit der globalen Vorlage der Anwendung.',
    previewDefaultHeading: 'Vorschau des aktuellen Standardtexts',
    editGlobalDefault: 'Globalen Standard bearbeiten',
    addRuleForEvent: 'Benutzerdefinierte Regel für dieses Ereignis hinzufügen',
    addRuleTitle: 'Benutzerdefinierte Regel hinzufügen',
    editRuleTitle: 'Benutzerdefinierte Regel bearbeiten',
    viewRuleTitle: 'Benutzerdefinierte Regel',
    ruleDrawerDesc:
      'Konfigurieren Sie Zustellkanäle und Nachrichtentext unabhängig voneinander; unveränderte Teile übernehmen weiterhin Standards.',
    scopeTaken: ' (hat bereits eine Regel)',
    duplicateRuleWarning:
      'Für {{event}} ({{scope}}) existiert bereits eine benutzerdefinierte Regel.',
    openExistingRule: 'Vorhandene Regel öffnen',
    ruleDeliveryInherit: 'Genehmigungskanälen folgen',
    ruleDeliveryCustom: 'Kanäle festlegen',
    ruleDeliveryCustomDesc: 'Kanäle für diesen Bereich überschreiben',
    ruleDeliveryOff: 'Nicht senden',
    ruleDeliveryOffDesc: 'Erinnerungen für diesen Bereich ausschalten',
    ruleDeliveryPaused: 'Pausiert',
    customCopyToggle: 'Nachrichtentext anpassen',
    customCopyFollowGlobal:
      'Deaktiviert lassen, um der globalen Vorlage zu folgen',
    customCopyFollowApproval:
      'Deaktiviert lassen, um dem Genehmigungstext zu folgen',
    sharedCopyTab: 'Gemeinsam (alle Kanäle)',
    addChannelCopy: 'Kanalspezifischer Text',
    removeChannelCopy: 'Kanalüberschreibung entfernen',
    channelCopyHint:
      'Überschreibt nur {{channel}}. Entfernen, um wieder dem gemeinsamen Text zu folgen.',
    channelCopyPreviewNote:
      'Hinweis: {{channel}} hat einen eigenen Text, der beim Versand Vorrang hat.',
    emailAutoLinkPreview:
      'Wird automatisch angehängt, wenn im E-Mail-Text keine Link-Variable vorhanden ist',
    noOpAddWarning:
      'Passen Sie mindestens Kanäle oder Nachrichtentext an: wählen Sie „Kanäle festlegen“, „Nicht senden“ oder aktivieren Sie „Nachrichtentext anpassen“.',
    noOpEditWarning:
      'Kanäle und Text entsprechen beide den Standards, was dem Fehlen einer Regel entspricht. Löschen Sie die Regel oder passen Sie den Text an.',
    deleteAndRestore: 'Löschen und Standard wiederherstellen',
    deleteRule: 'Regel löschen',
    saveRule: 'Regel speichern',
    ruleAddedToast:
      'Benutzerdefinierte Regel für {{event}} ({{scope}}) hinzugefügt.',
    ruleSavedToast: 'Regeländerungen gespeichert.',
    closeDrawer: 'Schließen',
    cancel: 'Abbrechen',
    enableRuleAria: 'Benachrichtigungen für {{name}} aktivieren',
    nodeSummaryTitle: 'Benachrichtigungseinstellungen',
    nodeSummaryDefaultChannels: 'Standardkanäle der Genehmigung: {{channels}}',
    nodeSummaryMuted:
      'Alle Benachrichtigungen sind für diese Genehmigung ausgeschaltet',
    nodeSummaryFollowAll:
      'Alle Ereignisse für diesen Knoten folgen den Genehmigungseinstellungen.',
    nodeSummaryAddRule: 'Regel für diesen Knoten hinzufügen',
    nodeSummaryAllConfigured: 'Alle Ereignisse konfiguriert',
    nodeSummaryGoToPage: 'Tab Benachrichtigungen öffnen',
    nodeSummaryEdit: 'Bearbeiten',
    nodeSummaryView: 'Ansehen',
    discardTitle: 'Änderungen verwerfen?',
    discardHint:
      'Wenn Sie ohne Speichern fortfahren, gehen die Änderungen an dieser Regel verloren.',
    nodeSummaryChannels: 'Kanäle: {{channels}}',
    nodeSummaryCustomCopy: 'Benutzerdefinierter Text',
    nodeSummaryFollowDefault: 'Folgt Standards',
    offHints: {
      todo: 'Bearbeiter erhalten keine Aufgabenerinnerungen und müssen das Genehmigungszentrum prüfen; der Ablauf könnte stocken.',
      unassigned:
        'Genehmigungsadministratoren werden nicht benachrichtigt, wenn ein Schritt keinen Bearbeiter hat.',
      cc: 'Personen in Kopie werden nicht benachrichtigt und müssen das Genehmigungszentrum prüfen.',
      approved:
        'Antragsteller werden nicht benachrichtigt, wenn die Genehmigung abgeschlossen ist.',
      rejected:
        'Antragsteller werden nicht benachrichtigt, wenn die Genehmigung abgelehnt wird.',
      returned:
        'Antragsteller werden nicht benachrichtigt, wenn die Genehmigung zur Änderung zurückgesendet wird.',
      terminated:
        'Antragsteller werden nicht benachrichtigt, wenn ein Administrator die Genehmigung beendet.',
      default: 'Empfänger erhalten für dieses Ereignis keine Erinnerungen.',
    },
    triggers: {
      todo: 'Sobald eine Aufgabe bearbeitet werden kann, ihren Bearbeiter benachrichtigen.',
      unassigned:
        'Wenn eine Aufgabe einen Bearbeiter braucht, die Genehmigungsadministratoren benachrichtigen.',
      cc: 'Wenn eine Kopie erstellt wird, die Person in Kopie benachrichtigen.',
      approved:
        'Wenn der Antrag genehmigt wird, den Antragsteller benachrichtigen.',
      rejected:
        'Wenn der Antrag abgelehnt wird, den Antragsteller benachrichtigen.',
      returned:
        'Wenn der Antrag zur Überarbeitung zurückgegeben wird, den Antragsteller benachrichtigen.',
      terminated:
        'Wenn ein Administrator die Genehmigung beendet, den Antragsteller benachrichtigen.',
    },
  },
};

export default adminDeDE;
