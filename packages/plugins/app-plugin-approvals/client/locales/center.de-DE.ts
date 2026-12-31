import type { LocaleResource } from '@nocobase/i18n';

import display from '../../shared/locales/document-display.de-DE.js';
import type center from './center.en-US.js';

const centerDeDE: LocaleResource<typeof center> = {
  unavailableNode:
    'Der Schritt wurde angehalten, weil das Plugin {{type}} nicht verfügbar war.',
  copy: {
    markRead: 'Als gelesen markieren',
    markUnread: 'Als ungelesen markieren',
    round: 'Einreichung {{seq}}',
    unreadHint:
      'Diese Kopie ist ungelesen. Das Öffnen markiert sie nicht als gelesen; verwenden Sie dafür die Schaltfläche oben.',
  },
  tabs: {
    pending: 'Wartet auf mich',
    done: 'Von mir bearbeitet',
    mine: 'Von mir gestartet',
    cc: 'In Kopie an mich',
  },
  empty: {
    pending: 'Keine Anträge warten auf Sie',
    done: 'Sie haben noch keine Anträge bearbeitet',
    mine: 'Sie haben noch keinen Antrag gestartet',
    cc: 'Sie haben noch keine Kopien erhalten',
  },
  filters: {
    search: 'Nach Titel oder Nummer suchen',
    approval: 'Genehmigung',
    allApprovals: 'Alle Genehmigungen',
    searchApprovals: 'Genehmigungen filtern',
    selectedApproval: 'Ausgewählte Genehmigung',
    clear: 'Filter löschen',
    searchIn: 'In {{name}} suchen',
    clearSearch: 'Suche löschen',
  },
  emptyHint: {
    pending: 'Anträge erscheinen hier, sobald sie auf Sie warten.',
    done: 'Hier erscheinen Anträge, die Sie genehmigt, abgelehnt, zurückgegeben oder erledigt haben.',
    mine: 'Hier erscheinen Ihre eingereichten Anträge und Entwürfe.',
    cc: 'Hier erscheinen Anträge, die Sie in Kopie erhalten.',
    filtered:
      'Wählen Sie eine andere Genehmigung oder Suche oder löschen Sie die Filter.',
  },
  statusTabs: {
    unread: 'Ungelesen',
    read: 'Gelesen',
    inProgress: 'In Bearbeitung',
    finished: 'Abgeschlossen',
    draft: 'Entwürfe',
    all: 'Alle',
    returned: 'Zurückgegeben',
  },
  count: {
    withAlert: '{{alert}} dringend, {{count}} aktiv',
    active: '{{count}} aktiv',
  },
  resultTabs: {
    approved: 'Genehmigt',
    rejected: 'Abgelehnt',
    returned: 'Zurückgegeben',
  },
  batch: {
    enter: 'Mehrere bearbeiten',
    exit: 'Beenden',
    selectAll: 'Alle geeigneten wählen ({{count}})',
    selected: '{{count}} ausgewählt',
    clear: 'Leeren',
    approve: 'Genehmigen ({{count}})',
    return: 'Zurückgeben ({{count}})',
    reject: 'Ablehnen ({{count}})',
    confirm: {
      approve: 'Ausgewählte Vorgänge genehmigen ({{count}})?',
      return: 'Ausgewählte Vorgänge zurückgeben ({{count}})?',
      reject: 'Ausgewählte Vorgänge ablehnen ({{count}})?',
    },
    hint: {
      approve: 'Jeder Vorgang geht zum nächsten Schritt.',
      return:
        'Jeder Vorgang geht zur Überarbeitung an die antragstellende Person zurück.',
      reject:
        'Eine Ablehnung beendet jeden Vorgang. Für Änderungen geben Sie ihn stattdessen zurück.',
    },
    skipped: 'Übersprungen, da der Schritt dies nicht zulässt: {{count}}.',
    opinion: 'Gemeinsamer Kommentar',
    opinionRequired: 'Erforderlich; wird jedem Vorgang hinzugefügt',
    opinionOptional: 'Optional; wird jedem Vorgang hinzugefügt',
    progress: '{{done}} von {{count}}',
    done: '{{action}}: {{count}} erledigt',
    needsDocument:
      'Öffnen Sie diesen Vorgang: Sein Schritt erfordert Eingaben oder bietet andere Optionen.',
  },
  list: {
    toSubmit: 'Einzureichen',
    view: 'Ansehen',
    unread: 'Ungelesen',
    loadMore: 'Mehr laden',
    end: 'Keine weiteren Einträge',
    failed: 'Die Liste konnte nicht geladen werden',
    retry: 'Erneut versuchen',
    noMatches: 'Keine Treffer für diesen Filter',
    pagination: 'Seiten',
    previous: 'Zurück',
    next: 'Weiter',
    page: 'Seite {{page}} von {{pages}}',
    read: 'Gelesen',
    step: 'Schritt',
    applicant: 'Antragsteller',
    number: 'Nummer',
    submitted: 'Eingereicht',
    field: '{{label}}: {{value}}',
    actingFor: 'für {{name}}',
    label: 'Genehmigungsliste',
    total: 'Gesamt: {{count}}',
    loadMoreCount: 'Mehr laden (noch {{count}})',
    switch: 'Vorgang wechseln',
    shownOf: '{{shown}} von {{total}} angezeigt',
    shown: '{{shown}} angezeigt',
    showAll: 'Alle anzeigen',
  },
  start: {
    action: 'Genehmigung starten',
    title: 'Genehmigung starten',
    search: 'Genehmigungen suchen',
    empty: 'Es gibt keine Genehmigungen, die Sie starten können',
    emptyAdmin: 'Erstellen Sie eine in der Genehmigungsverwaltung.',
    toAdmin: 'Zur Genehmigungsverwaltung',
    uncategorized: 'Sonstige',
    hint: 'Startbare Genehmigungen: {{count}}. Wählen Sie eine, um das Formular auszufüllen.',
    categories: 'Kategorien',
    back: 'Zurück zur Auswahl',
  },
  form: {
    reviewCurrent:
      'Prüfen Sie den aktuellen Antrag. Die ursprünglichen Werte konnten nicht bestätigt werden.',
    uncertain:
      'Der Vorgang war möglicherweise erfolgreich. Prüfen Sie den Status oder versuchen Sie es mit den ursprünglichen Werten erneut.',
    uncertainReloaded:
      'Der Vorgang war möglicherweise bereits vor dem Neuladen der Seite erfolgreich. Ihre Eingaben werden nicht auf diesem Gerät gespeichert, daher ist das Formular leer: Prüfen Sie zuerst den Status oder geben Sie dieselben Werte erneut ein, um es noch einmal zu versuchen.',
    check: 'Status prüfen',
    retrySubmit: 'Ursprünglichen Antrag erneut senden',
    retrySave: 'Original erneut speichern',
    noReceipt:
      'Noch kein Ergebnis. Prüfen Sie erneut, bevor Sie einen neuen Antrag stellen.',
    restore:
      'Stellen Sie die ursprünglichen Werte wieder her oder prüfen Sie den Status.',
    reviewDraft: 'Prüfen Sie vor dem Speichern den Entwurf.',
    confirmed:
      'Antrag #{{id}} ({{status}}). Spätere Änderungen bleiben auf dieser Seite.',
    restoreRow: 'Zeile wiederherstellen',
    rowState: {
      added: 'Hinzugefügt',
      modified: 'Geändert',
      removed: 'Entfernt',
    },
    rowActions: 'Zeilenaktionen',
    rowField: '{{name}}, Zeile {{row}}',
    addRow: 'Zeile hinzufügen',
    removeRow: 'Zeile entfernen',
    submit: 'Einreichen',
    saveDraft: 'Entwurf speichern',
    deleteDraft: 'Entwurf löschen',
    deleteDraftConfirm:
      'Der Entwurf und sein Inhalt werden gelöscht. Dies kann nicht rückgängig gemacht werden.',
    submitted: 'Eingereicht',
    draftSaved: 'Entwurf gespeichert',
    draftDeleted: 'Entwurf gelöscht',
    discard: 'Verwerfen',
    discardTitle: 'Diesen Antrag verwerfen?',
    discardConfirm:
      'Der Antrag und die eingegebenen Angaben werden gelöscht. Dies kann nicht rückgängig gemacht werden.',
    discarded: 'Antrag verworfen',
    required: 'Dieses Feld ist erforderlich',
    invalid: 'Dieser Wert ist ungültig',
    noFields: 'Hier ist nichts auszufüllen.',
    dropped:
      'Die Genehmigung wurde geändert. Diese Felder werden nicht eingereicht: {{fields}}',
    title: 'Formular ausfüllen',
    hint: 'Nach dem Absenden erscheint der Vorgang unter Ihren gestarteten und geht zum ersten Schritt.',
  },
  leave: {
    title: 'Diese Seite verlassen?',
    description: 'Ihre Eingaben wurden nicht gespeichert.',
    stay: 'Bleiben',
    leave: 'Verlassen',
  },
  path: {
    deferred: 'Wird beim Erreichen des Schritts festgelegt',
    title: 'Voraussichtlicher Genehmigungsablauf',
    hint: 'Schritte in dieser Reihenfolge: {{count}}',
    filling: 'Wird ausgefüllt',
    titleCount_one: 'Voraussichtlicher Genehmigungsablauf ({{count}} Schritt)',
    titleCount_other:
      'Voraussichtlicher Genehmigungsablauf ({{count}} Schritte)',
    failed:
      'Der voraussichtliche Genehmigungsablauf konnte nicht ermittelt werden.',
    empty: 'Füllen Sie das Formular aus, um die Bearbeiter vorab zu sehen.',
    stale:
      'Der Ablauf konnte nicht aktualisiert werden; angezeigt wird das vorherige Ergebnis.',
    toAdmin: 'Kein Bearbeiter gefunden; einem Administrator zugewiesen',
    autoApprove: 'Übersprungen (kein Bearbeiter gefunden)',
    later: 'Wird beim Erreichen des Schritts festgelegt',
    total_one: '{{count}} Schritt, {{skipped}} übersprungen',
    total_other: '{{count}} Schritte, {{skipped}} übersprungen',
  },
  nodeType: {
    approve: 'Genehmigung',
    handle: 'Bearbeitung',
    cc: 'Kopie',
  },
  mode: {
    any: 'eine Person',
    all: 'alle',
    seq: 'einstimmig, der Reihe nach',
  },
  auto: {
    label: 'Automatisch',
    applicant: 'Bearbeiter ist der Antragsteller selbst',
  },
  taskStatus: {
    waiting: 'wartet',
    pending: 'ausstehend',
    unassigned: 'Bearbeiter fehlt',
    approved: 'genehmigt',
    rejected: 'abgelehnt',
    returned: 'zurückgegeben',
    done: 'erledigt',
    transferred: 'übertragen',
    cancelled: 'nicht mehr nötig',
    unread: 'ungelesen',
    read: 'gelesen',
  },
  event: {
    transferTo: 'an {{name}} übertragen',
    transferFromTo: 'Aufgabe von {{from}} an {{to}} übertragen',
    moreSeats_one:
      'Sie haben noch {{count}} ausstehende Aufgabe in diesem Antrag.',
    moreSeats_other:
      'Sie haben noch {{count}} ausstehende Aufgaben in diesem Antrag.',
    save: 'gespeichert',
    submit: 'eingereicht',
    resubmit: 'erneut eingereicht',
    approve: 'genehmigt',
    reject: 'abgelehnt',
    done: 'erledigt',
    return: 'zurückgegeben',
    transfer: 'übertragen',
    comment: 'kommentiert',
    withdraw: 'zurückgezogen',
    cancel: 'Antrag storniert',
    terminate: 'beendet',
    cc: 'in Kopie gesendet',
    read: 'als gelesen markiert',
    unread: 'als ungelesen markiert',
    branch: 'Zweig ausgewählt',
    emptyBranch: 'leeren Zweig übersprungen',
    resolve: 'zuständige Personen ermittelt',
  },
  steps: {
    label: 'Fortschritt',
    submit: 'Einreichen',
    skipped: 'Übersprungen',
    stopped: 'Nicht abgeschlossen',
    branch: 'Verzweigung',
  },
  flow: {
    initialValues: 'Werte beim Einreichen',
    computed: 'Automatisch berechnet',
    inProgress: 'In Bearbeitung',
    waitingFor: 'Wartet auf {{people}}',
    unassigned:
      'Kein Bearbeiter gefunden; Zuweisung durch einen Administrator steht aus',
    system: 'System',
    separator: ', ',
    personStatus: '{{name}}: {{status}}',
    notStarted: 'Der Antrag wurde noch nicht eingereicht.',
    earlierRun: 'Einreichung {{seq}}, zurückgegeben',
    earlierRunWithdrawn: 'Einreichung {{seq}}, zurückgezogen',
    end: 'Ende',
    ccTo: 'in Kopie an {{people}}',
    applicant: 'Antragsteller',
    editing: 'In Überarbeitung',
    editingHint:
      'Der Antragsteller muss den Antrag überarbeiten und erneut einreichen',
  },
  wait: {
    label: 'Wartezeit: {{duration}}',
    now: 'weniger als eine Minute',
    minutes_one: '{{count}} Minute',
    minutes_other: '{{count}} Minuten',
    hours_one: '{{count}} Stunde',
    hours_other: '{{count}} Stunden',
    days_one: '{{count}} Tag',
    days_other: '{{count}} Tage',
  },
  files: {
    preview: 'Vorschau',
    download: 'Herunterladen',
    remove: 'Entfernen',
    previewName: 'Vorschau von {{name}}',
    downloadName: '{{name}} herunterladen',
    removeName: '{{name}} entfernen',
  },
  detail: {
    changedByApprover: 'Von einer genehmigenden Person geändert',
    adminView:
      'Administratoren sehen alle Felder, die der Antrag verwendet, schreibgeschützt.',
    title: 'Antrag',
    back: 'Zurück',
    forbidden: 'Sie haben keine Berechtigung, diesen Antrag anzusehen',
    notFound: 'Der Antrag existiert nicht oder wurde gelöscht',
    refresh: 'Aktualisieren',
    updated:
      'Der Antrag wurde aktualisiert. Beim Aktualisieren wird der neueste Stand angezeigt; Ihre Eingaben können dabei verloren gehen.',
    handle: 'Ihre Bearbeitung',
    handleHint:
      'Sie bearbeiten „{{node}}“. Die bearbeitbaren Felder sind in diesem Schritt auszufüllen oder zu ändern.',
    resubmit: 'Ändern und erneut einreichen',
    returnedBy: 'Zurückgegeben von {{name}}: {{comment}}',
    withdrawnBy: 'Zurückgezogen von {{name}}',
    content: 'Inhalt',
    myTask: 'Meine Aufgabe',
    flow: 'Ablauf',
    activity: 'Aktivität',
    handleHintFields:
      'Sie bearbeiten diesen Schritt. Füllen Sie die Felder unten aus oder ändern Sie sie.',
    resubmitHint:
      'Nehmen Sie die gewünschten Änderungen vor und reichen Sie den Antrag erneut ein.',
    resubmitHintWithdrawn:
      'Nehmen Sie Ihre Änderungen vor und reichen Sie den Antrag erneut ein. Die Genehmigung beginnt wieder beim ersten Schritt.',
    opinionLabel: 'Kommentar zur Entscheidung',
    opinionPlaceholder: 'Optional; beim Ablehnen oder Zurückgeben erforderlich',
    nextStep: 'Nach der Genehmigung geht es weiter mit „{{node}}“',
    moreHint: {},
    moreActions: 'Weitere Aktionen',
    copyLink: 'Link kopieren',
    linkCopied: 'Link kopiert',
    submittedAt: 'Eingereicht: {{time}}',
    ended: '{{status}}, {{time}}',
    commentLabel: 'Kommentar',
    commentPlaceholder:
      'Kommentar schreiben, sichtbar für alle mit Zugriff auf den Antrag',
    send: 'Senden',
    more: 'Mehr',
    nextItem: 'Nächster Antrag',
    none: 'Wählen Sie einen Vorgang aus',
    backToList: 'Zurück zur Liste',
    print: 'Drucken',
    sides: {
      progress: 'Fortschritt',
      activity: 'Aktivität',
      info: 'Angaben',
    },
  },
  withdraw: {
    never: 'Dieser Antrag kann nicht zurückgezogen werden',
    beforeFirstAction:
      'Der Antrag wurde bereits bearbeitet und kann nicht mehr zurückgezogen werden',
  },
  info: {
    title: 'Informationen',
    number: 'Nummer',
    approval: 'Genehmigung',
    version: 'Version',
    versionValue: 'V{{no}} (Version beim Einreichen, gilt bis zum Abschluss)',
    current: 'Aktueller Schritt',
    record: 'Geschäftsdatensatz',
    submitted: 'Eingereicht',
    ended: 'Abgeschlossen',
    status: 'Status',
  },
  done: 'Ausgeführt: {{action}}',
  op: {
    approve: {
      title: 'Genehmigen',
      description: '',
      hint: '',
    },
    reject: {
      title: 'Ablehnen',
      description:
        'Das Ablehnen beendet den Antrag. Wenn Sie Änderungen wünschen, geben Sie ihn stattdessen zurück.',
      hint: '',
    },
    complete: {
      title: 'Erledigen',
      description: '',
      hint: '',
    },
    return: {
      title: 'Zurückgeben',
      description: '',
      hint: '',
    },
    resubmit: {
      title: 'Erneut einreichen',
      description: '',
      hint: '',
    },
    withdraw: {
      title: 'Zurückziehen',
      description:
        'Die Genehmigenden sehen den Antrag dann nicht mehr. Sie können ihn ändern und erneut einreichen oder stornieren.',
      hint: '',
    },
    cancel: {
      title: 'Antrag stornieren',
      description:
        'Das Stornieren beendet den Antrag endgültig. Er kann nicht wiederhergestellt, geändert oder erneut eingereicht werden.',
      hint: '',
    },
    comment: {
      title: 'Kommentieren',
      description: '',
      hint: 'Ein Kommentar ändert den Ablauf nicht. Alle, die diesen Antrag sehen können, können ihn lesen.',
    },
    terminate: {
      skip: 'Hooks überspringen und beenden',
      warning:
        'Beim Überspringen entfällt die Geschäftslogik der Hooks. Offene Aufgaben werden geschlossen und der Antragsteller wird benachrichtigt.',
      skipped: 'beendet (Hooks übersprungen)',
      title: 'Beenden',
      description: '',
      hint: 'Der Antrag endet sofort. Der Antragsteller wird benachrichtigt und kann den Grund lesen.',
    },
  },
  dialog: {
    cancel: 'Abbrechen',
    confirm: '{{action}}',
    comment: 'Kommentar',
    reason: 'Grund',
    returnTo: 'Zurückgeben an',
    applicant: 'Antragsteller',
    person: 'Person',
    commentRequired: 'Geben Sie einen Kommentar ein',
    targetRequired: 'Wählen Sie, wohin der Antrag zurückgegeben wird',
    personRequired: 'Wählen Sie eine Person aus',
    task: 'Aufgabe',
  },
  picker: {
    namesakeNotice:
      'Eine weitere aktive Person heißt ebenfalls {{name}}. Prüfen Sie, ob Sie die richtige Person gewählt haben, bevor Sie fortfahren.',
    namesakeTag: 'Gleicher Name',
    typeToSearch: 'Zum Suchen einen Namen eingeben',
    selectAll: 'Alle Datensätze übernehmen',
    scopeChanged:
      'Der Auswahlbereich hat sich geändert. Prüfen Sie die zuvor ausgewählten Datensätze vor dem Absenden.',
    removeEarlierSelection: 'Vorherige Auswahl entfernen',
    chooseDependency: 'Zuerst den abhängigen Feldwert auswählen.',
    replaceRecord: 'Ausgewählten Datensatz ersetzen?',
    replaceHint:
      'Behalten Sie Ihre Änderungen oder übernehmen Sie die Werte des neu ausgewählten Datensatzes.',
    keepEdits: 'Änderungen behalten',
    useNewValues: 'Neue Datensatzwerte verwenden',
    recordsFailed: 'Datensätze konnten nicht geladen werden.',
    chooseRecord: 'Datensätze auswählen',
    recordKey: 'Datensatzschlüssel',
    findRecord: 'Suchen',
    noRecords: 'Keine Datensätze gefunden',
    search: 'Nach Namen suchen',
    selected: 'Ausgewählt: {{names}}',
    withUsername: '{{name}} ({{username}})',
    userId: 'Benutzer-ID {{id}}',
    failed: 'Personen konnten nicht geladen werden',
    disabled: 'Deaktiviert',
    none: 'Keine passenden Benutzer',
  },
  people: {
    separator: ', ',
    more: '{{names}} und {{count}} weitere',
  },
  errors: {
    HOOK_FAILED:
      'Die Geschäftslogik der Genehmigung ist fehlgeschlagen. Versuchen Sie es erneut.',
    externalReadTimeout:
      'Die externe Datenbank hat nicht rechtzeitig geantwortet. Versuchen Sie es erneut.',
    network: 'Netzwerkfehler. Versuchen Sie es erneut.',
    generic: 'Der Vorgang ist fehlgeschlagen.',
    genericWithId: 'Der Vorgang ist fehlgeschlagen (Anfrage {{requestId}}).',
    fieldsInvalid:
      'Korrigieren Sie die markierten Felder und versuchen Sie es erneut.',
    reloaded:
      'Dieser Antrag wurde von einer anderen Person aktualisiert. Die neueste Version wurde geladen.',
    DRAFT_CHANGED:
      'Diese Version wurde kürzlich geändert. Aktualisieren Sie die Seite und speichern Sie erneut.',
    VERSION_NOT_FOUND: 'Diese Version wurde gelöscht.',
    VERSION_ACTIVE:
      'Der Agent kann die aktive Version nicht bearbeiten. Kopieren Sie sie, wechseln Sie die Version oder deaktivieren Sie die Genehmigung.',
    VERSION_FROZEN:
      'Für diese Version gibt es bereits Anträge, daher kann sie nicht mehr geändert werden. Ändern Sie den Genehmigungsablauf im Repository der Anwendung und stellen Sie die Anwendung erneut bereit.',
    rebuildApproval:
      'Stellen Sie diesen Genehmigungsablauf im Repository wieder her und erstellen Sie die Anwendung neu, bevor Sie diese Version verwenden.',
    DEFINITION_INVALID:
      'Die Prüfung ist fehlgeschlagen. Sehen Sie sich die Diagnose der Version an.',
    formChanged:
      'Das Formular wurde aktualisiert. Nach dem Neuladen bleiben Eingaben in Feldern erhalten, die weiterhin bearbeitbar sind und denselben Typ haben.',
    refreshForm: 'Formular aktualisieren',
    HAS_DOCUMENTS:
      'Diese Version kann nicht gelöscht werden, weil vorhandene Anträge sie verwenden.',
    DRAFT_HAS_CONFLICTS:
      'Prüfen und bestätigen Sie die Migrationskonflikte in der Diagnose der Version.',
    DOCUMENT_CHANGED:
      'Der Antrag wurde aktualisiert. Laden Sie ihn neu, bevor Sie fortfahren.',
    DOCUMENT_NOT_FOUND: 'Der Antrag existiert nicht oder wurde gelöscht.',
    TASK_NOT_FOUND: 'Die Aufgabe existiert nicht.',
    TASK_NOT_PENDING: 'Diese Aufgabe wurde bereits bearbeitet.',
    NOT_PARTICIPANT: 'Sie sind an diesem Antrag nicht beteiligt.',
    NOT_INITIATOR: 'Nur der Antragsteller kann diese Aktion ausführen.',
    NOT_ASSIGNEE: 'Diese Aufgabe ist Ihnen nicht zugewiesen.',
    PERMISSION_DENIED: 'Sie haben keine Berechtigung für diese Aktion.',
    ENV_MISSING:
      'Erforderliche Bearbeiter fehlen. Weisen Sie sie zu, bevor Sie diese Version verwenden.',
    CODE_NOT_ALLOWED:
      'Zum Bearbeiten von Oberflächencode ist die Berechtigung „Genehmigungscode bearbeiten“ erforderlich.',
    VERSION_NOT_PENDING:
      'Diese Version wurde bereits verarbeitet. Aktualisieren Sie die Seite, um den neuesten Status zu sehen.',
    APPROVAL_DISABLED: 'Dieser Genehmigungsablauf ist deaktiviert.',
    APPROVAL_FLOW_NOT_FOUND: 'Der Genehmigungsablauf existiert nicht.',
    INVALID_DOCUMENT_STATE:
      'Diese Aktion ist im aktuellen Status des Antrags nicht möglich.',
    ACTION_NOT_ALLOWED: 'Diese Aktion ist in diesem Schritt nicht möglich.',
    WITHDRAW_NOT_ALLOWED: 'Dieser Antrag kann nicht mehr zurückgezogen werden.',
    COMMENT_REQUIRED: 'Ein Kommentar ist erforderlich.',
    FIELD_NOT_WRITABLE:
      'Ein geändertes Feld ist in diesem Schritt nicht bearbeitbar.',
    FIELD_REQUIRED: 'Füllen Sie alle Pflichtfelder aus.',
    INVALID_RETURN_TARGET:
      'Die Rückgabe an den ausgewählten Schritt ist nicht möglich.',
    INVALID_ASSIGNEE: 'Der ausgewählte Benutzer kann nicht zugewiesen werden.',
    ASSIGNEE_LIMIT: 'Ein Schritt kann höchstens 500 Bearbeiter haben.',
    ASSIGNEE_UNAVAILABLE:
      'Der ausgewählte Benutzer ist derzeit nicht verfügbar.',
    NO_ASSIGNEE:
      'Für den Schritt „{{stepName}}“ ist kein Bearbeiter verfügbar. Der Genehmigungsablauf ist falsch konfiguriert und kann nicht fortgesetzt werden, daher wurde diese Aktion nicht ausgeführt. Wenden Sie sich an einen Administrator.',
    AGENT_NOT_ALLOWED: 'Der Agent kann diese Aktion nicht ausführen.',
    UPLOAD_BUSY:
      'Eine andere Ihrer Dateien wird noch hochgeladen. Versuchen Sie es danach erneut.',
  },
  status: display.status,
  values: display.values,
};

export default centerDeDE;
