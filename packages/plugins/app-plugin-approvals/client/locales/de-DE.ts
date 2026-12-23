import accessDeDE from '../../shared/locales/access.de-DE.js';
import notificationsDeDE from '../../shared/locales/notifications.de-DE.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.de-DE.js';
import flowView from './flow-view.de-DE.js';
import versionPage from './version-page.de-DE.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.de-DE.js';

const deDE: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessDeDE,
  ...notificationsDeDE,
  delivery: {
    pending: 'Erste Aktivierung ausstehend',
    unpublished: 'V{{no}} unveröffentlicht',
  },
  nav: {
    center: 'Genehmigungen',
    groupApprovals: 'Genehmigungen',
    admin: 'Genehmigungen',
    administration: 'Genehmigungsverwaltung',
    adminDescription:
      'Eingereichte Genehmigungen prüfen und Genehmigungsabläufe verwalten.',
  },
  center: {
    ...center,
    filters: { ...center.filters, searchApprovals: 'Genehmigungen filtern' },
    statusTabs: { ...center.statusTabs, draft: 'Entwürfe' },
    list: { ...center.list, retry: 'Erneut versuchen' },
    dialog: { ...center.dialog, cancel: 'Abbrechen' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'Diese Version wurde bereits für Anträge verwendet und kann nicht geändert werden. Ändern Sie die Genehmigung im Repository der Anwendung und liefern Sie sie erneut aus.',
      rebuildApproval:
        'Stellen Sie diesen Genehmigungsablauf im Repository wieder her und erstellen Sie die Anwendung neu, bevor Sie diese Version verwenden.',
      ENV_MISSING:
        'Erforderliche Bearbeiter fehlen. Weisen Sie sie zu, bevor Sie diese Version verwenden.',
      VERSION_ACTIVE:
        'Der Agent kann die aktive Version nicht bearbeiten. Kopieren Sie sie, wechseln Sie die Version oder deaktivieren Sie die Genehmigung.',
      refreshForm: 'Formular aktualisieren',
      fieldsInvalid:
        'Korrigieren Sie die markierten Felder und versuchen Sie es erneut.',
    },
    steps: { ...center.steps, branch: 'Verzweigung' },
    copy: {
      markRead: 'Als gelesen markieren',
      markUnread: 'Als ungelesen markieren',
      round: 'Einreichung {{seq}}',
    },
    event: {
      ...center.event,
      transferTo: 'hat sie an {{name}} übergeben',
      transferFromTo: 'hat die Aufgabe von {{from}} an {{to}} übergeben',
      moreSeats_one: 'Sie haben noch {{count}} Aufgabe in dieser Genehmigung.',
      moreSeats_other:
        'Sie haben noch {{count}} Aufgaben in dieser Genehmigung.',

      read: 'als gelesen markiert',
      unread: 'als ungelesen markiert',
    },
    form: {
      ...center.form,
      reviewCurrent:
        'Prüfen Sie den aktuellen Antrag. Die ursprünglichen Werte konnten nicht bestätigt werden.',
      uncertain:
        'Der Vorgang war möglicherweise erfolgreich. Prüfen Sie den Status oder versuchen Sie es mit den ursprünglichen Werten erneut.',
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
      dropped:
        'Die Genehmigung wurde geändert. Diese Felder werden nicht gesendet: {{fields}}',
      restoreRow: 'Zeile wiederherstellen',
      rowState: {
        added: 'Hinzugefügt',
        modified: 'Geändert',
        removed: 'Entfernt',
      },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        'Eine weitere aktive Person heißt ebenfalls {{name}}. Prüfen Sie, ob Sie die richtige Person gewählt haben, bevor Sie fortfahren.',
      namesakeTag: 'Gleicher Name',
      typeToSearch: 'Zum Suchen einen Namen eingeben',
      withUsername: '{{name}} ({{username}})',
      userId: 'Benutzer-ID {{id}}',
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
    },
  },
  admin: {
    ...admin,
    home: {
      denied: 'Sie können hier noch nichts sehen',
      deniedHint:
        'Bitten Sie einen Administrator um die Berechtigung „Genehmigungsabläufe ansehen“ oder „Alle Anträge ansehen“.',
    },
    designer: {
      ...admin.designer,
      back: 'Zurück zu den Genehmigungen',
      notFound: 'Diese Genehmigung existiert nicht',
      failed: 'Die Genehmigung konnte nicht geladen werden',
    },
    people: {
      ...admin.people,
      none: 'Niemand ausgewählt',
    },
    versionPage,
    flowView,
    designerView,
    documents: {
      ...admin.documents,
      denied: 'Sie können keine Anträge sehen',
      deniedHint:
        'Alle Anträge zu sehen erfordert die Berechtigung „Alle Anträge ansehen“.',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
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
    list: {
      ...admin.list,
      open: 'Öffnen',
      denied: 'Sie können keine Genehmigungsabläufe sehen',
      deniedHint:
        'Diese Seite erfordert die Berechtigung „Genehmigungsabläufe ansehen“.',
    },
    events: {
      ...admin.events,
      refKey: 'Referenzschlüssel setzen',
    },
  },
  timeControl: { hour: 'Stunde', minute: 'Minute' },
  actions: { close: 'Schließen', done: 'Fertig' },
  status: { loading: 'Wird geladen' },
};

const resource: ApprovalFlowsResource = {
  ...deDE,
  admin: mergeMessages(deDE.admin, versionDetail),
};

export default resource;
