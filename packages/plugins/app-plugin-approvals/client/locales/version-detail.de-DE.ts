import type admin from './admin.en-US.js';
import type { PartialMessages } from './merge-messages.js';

// The version page's texts that this language had left in English.
const versionDetail: PartialMessages<typeof admin> = {
  list: {
    emptyHint:
      'Erstellen Sie eine Genehmigung und aktivieren Sie sie, um Anträge anzunehmen.',
    unpublishedHint: 'Aktivieren Sie die Genehmigung, um Anträge anzunehmen',
    missingPeopleLong:
      'In V{{no}} fehlen Personen; sie kann nicht verwendet werden',
    statusFilter: {
      label: 'Status',
    },
    menu: {
      label: 'Weitere Aktionen für {{name}}',
    },
  },
  designer: {
    notFound: 'Diese Genehmigung existiert nicht',
    failed: 'Die Genehmigung konnte nicht geladen werden',
    back: 'Zurück zu den Genehmigungen',
    inFlight_one: '{{count}} in Bearbeitung',
    inFlight_other: '{{count}} in Bearbeitung',
  },
  review: {
    switch: 'Version wechseln',
    problemReason: {
      summaryTooMany:
        'Die Zusammenfassung enthält {{count}} Felder; eine Genehmigungskarte zeigt nur die ersten {{max}}.',
    },
    conflictBadge: 'Migrierte Konflikte prüfen',
  },
  tabs: {
    basic: 'Grundinformationen',
    config: 'Genehmigungskonfiguration',
    display: 'Titel und Zusammenfassung',
    fields: 'Formularfelder',
    flow: 'Ablaufdesign',
    items: 'Anträge',
    layout: 'Oberflächendesign',
    notifications: 'Benachrichtigungen',
    people: 'Personen',
    permissions: 'Feldberechtigungen',
    events: 'Ereignisse',
  },
  layout: {
    noFields: 'Dieser Schritt zeigt keine Felder.',
    custom: 'Benutzerdefiniert',
    steps: 'Schritte',
  },
  fields: {
    startForm: 'Startformular',
    empty:
      'Fügen Sie ein Feld hinzu, um festzulegen, was Antragsteller eingeben können.',
    field: 'Feld',
    required: 'Pflichtfeld',
    shownAs: 'Angezeigt als',
    title: 'Felder',
    optionList: 'Optionen: {{options}}',
    widget: {
      date: 'Datumsauswahl',
      datetime: 'Datums- und Zeitauswahl',
      email: 'E-Mail-Eingabe',
      file: 'Upload einer Datei',
      files: 'Upload mehrerer Dateien',
      json: 'JSON-Editor',
      money: 'Betragseingabe',
      multiSelect: 'Kontrollkästchenliste',
      number: 'Zahleneingabe',
      percent: 'Prozenteingabe',
      phone: 'Telefoneingabe',
      select: 'Dropdown',
      subtable: 'Zeilentabelle',
      text: 'Texteingabe',
      textarea: 'Textbereich',
      time: 'Zeitauswahl',
      toggle: 'Schalter',
      url: 'URL-Eingabe',
    },
  },
  start: {
    allUsers: 'Alle Benutzer',
    canStartPending: 'Zähle, wer sie starten kann…',
    canStart_one: 'Kann sie jetzt starten: {{count}} Person',
    canStart_other: 'Können sie jetzt starten: {{count}} Personen',
    draft: 'Entwürfe erlauben',
    draftHint:
      'Antragsteller können einen Entwurf speichern und später einreichen',
    selectedUsers: 'Nur ausgewählte Benutzer',
    submitting: 'Einreichen',
    who: 'Wer sie starten kann',
  },
  display: {
    addField: 'Feld hinzufügen',
    applicant: 'Antragsteller',
    createdAt: 'Gestartet am',
    example: 'Beispiel:',
    hiddenAt:
      '„{{node}}“ kann „{{field}}“ nicht sehen, daher lässt die Aufgabenzusammenfassung es weg.',
    insert: 'Klicken, um eine Variable einzufügen',
    insertLabel: 'Einfügen:',
    noSummary: 'Noch keine Zusammenfassungsfelder',
    notifyTitle: 'Neue Genehmigung: {{name}}',
    pending: 'Wartet',
    preview: 'In der Aufgabenliste',
    previewHint:
      'So sehen es die Personen eines Schritts, gemäß ihren Feldberechtigungen',
    publishHint:
      'Titel und Zusammenfassung werden in dieser Version gespeichert.',
    removeSummary: '{{name}} entfernen',
    removeVariable: '{{name}} entfernen',
    sampleApplicant: 'Antragsteller',
    summary: 'Zusammenfassungsfelder (bis zu {{max}})',
    summaryTitle: 'Zusammenfassung',
    title: 'Titelvorlage',
    titleHint:
      'Text und Felder in Reihenfolge. Klicken Sie auf ein Feld, um es zu entfernen.',
    titlePlaceholder: 'Text eingeben',
    titleText: 'Text',
    titleTextAfter: 'Text nach {{name}}',
    titleLanguage: 'Sprache des Titels',
    originalTitle: 'Ursprünglicher Titel',
  },
  basic: {
    enabledNoVersion:
      'Verwenden Sie die geprüfte Version, um Anträge anzunehmen.',
    setup: {
      publish: 'Diese Version verwenden',
      publishHint: 'Verwenden Sie diese Version, um Anträge anzunehmen',
    },
    applicantGuide: 'Hinweise für Antragsteller',
    applicantGuideNote:
      'Wird unter der Genehmigung auf der Startseite und oben im Antragsformular angezeigt, damit Antragsteller wissen, wann und wie sie sie nutzen.',
    descriptionPlaceholder:
      'Wofür diese Genehmigung dient, angezeigt für die Personen, die sie starten',
    documentDisplay: 'Anzeige der Genehmigung',
    entry: 'Starteinstieg',
    initiatorsDescription:
      'Legen Sie fest, wer diese Genehmigung im Genehmigungscenter einreichen kann.',
    initiatorsEmpty:
      'Noch keine Antragsteller festgelegt. Niemand kann diese Genehmigung einreichen.',
    initiatorsTitle: 'Wer sie starten kann',
    noDescription: 'Keine Beschreibung',
    preview: 'Im Genehmigungscenter unter „Genehmigung starten“',
    previewCategory: 'In der Gruppe „{{category}}“ angezeigt',
    previewUncategorized: 'Ohne Kategorie unter Sonstige angezeigt',
    unreadable: 'approval.json kann nicht gelesen werden.',
    deleted: 'Die Genehmigung wurde gelöscht',
    deleteTitle: 'Diese Genehmigung löschen?',
    deleteConfirm:
      'Wenn das Verzeichnis der Genehmigung noch in Git liegt, wird sie beim nächsten Start erneut importiert. Ihre Versionen und Einstellungen werden gelöscht. Geben Sie zur Bestätigung {{key}} ein.',
    deleteTyped: 'Schlüssel der Genehmigung',
    delete: 'Genehmigung löschen',
    deleteReferenced:
      'Dieser Ablauf hat Anträge. Sie können ihn deaktivieren, aber nicht löschen.',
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
    sourceNode: 'Dieser Knoten',
    nodeOverrides_one: '{{count}} Knoten angepasst',
    nodeOverrides_other: '{{count}} Knoten angepasst',
    nodeChannels: 'Dieser Knoten hat eigene Kanaleinstellungen.',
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
      approval: 'Genehmigung und Knoten',
      people: 'Personen und Aktion',
      fields: 'Formularfelder',
    },
    variables: {
      document: {
        url: 'Genehmigungslink',
        id: 'Genehmigungs-ID',
        title: 'Titel der Genehmigung',
        refKey: 'Referenzschlüssel',
        status: 'Status der Genehmigung',
      },
      approval: {
        key: 'Schlüssel der Genehmigung',
        name: 'Name der Genehmigung',
      },
      node: {
        key: 'Knotenschlüssel',
        name: 'Knotenname',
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
    sampleNode: 'Knoten: {{node}}',
    plainTextEmail: 'E-Mail als reiner Text',
    sampleRef: 'Ref. {{ref}}',
    emailChannelNote: 'Die tatsächliche Darstellung hängt vom E-Mail-Kanal ab',
    sample: 'Beispielantrag',
    samplePerson: 'Alex',
    sampleComment: 'Bitte prüfen Sie die Angaben.',
    invalid: 'Prüfen Sie {{file}} in der Codeansicht.',
    missingTranslation:
      'Noch keine Übersetzung für {{language}}. Empfänger, die {{language}} lesen, erhalten den hier angezeigten Text in {{source}}; bearbeiten Sie ihn, um ihn zu übersetzen.',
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
  fieldDesigner: {
    type: 'Feldtyp',
    generatedStartForm:
      'Dieses Standardformular wird aus den Formularfeldern und ihren Berechtigungen im Startschritt erzeugt.',
    recordPicker: 'Datensatzauswahl',
  },
};

export default versionDetail;
