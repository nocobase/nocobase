import type { TableViewsResource } from './en-US.js';

const deDE: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'Tabelleneinstellungen',
      title: 'Tabelleneinstellungen',
      description:
        'Eigene Spalten, Sortierung, Standardfilter und Export in Listen, die Tabelleneinstellungen anbieten.',
      customize: 'Tabelleneinstellungen verwenden',
      publish: 'Tabellenstandard für alle festlegen',
    },
    settings: 'Tabelleneinstellungen',
    settingsCustomized: 'Tabelleneinstellungen (Ihre Einstellungen gelten)',
    search: 'Suchen',
    export: 'Exportieren',
    exporting: 'Wird exportiert…',
    exportFailed:
      'Der Export konnte nicht abgeschlossen werden. Versuchen Sie es erneut.',
    loadFailed: 'Die Tabelleneinstellungen konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    defaultRange: 'Standardbereich: {{conditions}}',
    and: '; ',
    me: 'Ich',
    ops: {
      eq: 'ist',
      ne: 'ist nicht',
      contains: 'enthält',
      gte: 'ist mindestens',
      lte: 'ist höchstens',
      empty: 'ist leer',
      notEmpty: 'ist nicht leer',
      within: 'liegt in',
    },
    ranges: {
      today: 'heute',
      thisWeek: 'diese Woche',
      thisMonth: 'diesen Monat',
      lastNDays: 'den letzten N Tagen',
      lastDays_one: 'dem letzten {{count}} Tag',
      lastDays_other: 'den letzten {{count}} Tagen',
    },
    errors: {
      pending:
        'Das vorherige Speichern ist möglicherweise nicht abgeschlossen. Versuchen Sie es erneut oder laden Sie die Seite neu.',
      forbidden: 'Sie sind nicht berechtigt, diese Änderung vorzunehmen.',
      notFound: 'Diese Tabelle bietet keine Einstellungen mehr.',
      fieldNotAllowed:
        'Diese Tabelle kann so nicht gefiltert oder sortiert werden.',
      failed:
        'Die Einstellungen konnten nicht gespeichert werden. Versuchen Sie es erneut.',
    },
    drawer: {
      title: 'Tabelleneinstellungen',
      description:
        'Gilt nur für Sie. Änderungen gelten sofort und werden automatisch gespeichert.',
      saving: 'Wird gespeichert…',
      saved: 'Gespeichert',
      tabs: {
        columns: 'Spalten',
        sort: 'Sortierung',
        filters: 'Standardfilter',
        display: 'Anzeige',
      },
      show: '{{name}} anzeigen',
      label: 'Anzeigename für {{name}}',
      rename: '{{name}} umbenennen',
      confirmLabel: 'Namen speichern',
      originalName: 'Ursprünglicher Name: {{name}}',
      drag: 'Ziehen oder Pfeiltasten verwenden, um {{name}} zu verschieben',
      freeze: 'Erste Spalten fixieren',
      freezeNone: 'Keine',
      freezeCount_one: 'Erste {{count}} Spalte',
      freezeCount_other: 'Erste {{count}} Spalten',
      widthHint:
        'Ziehen Sie den Rand einer Spalte in der Kopfzeile, um die Breite zu ändern; doppelklicken Sie, um sie an den Inhalt anzupassen.',
      addSort: 'Sortierfeld hinzufügen',
      noSort:
        'Keine Sortierfelder; es gilt die Standardreihenfolge der Tabelle.',
      sortField: 'Sortierfeld',
      direction: 'Richtung',
      ascending: 'Aufsteigend',
      descending: 'Absteigend',
      remove: 'Entfernen',
      filtersHint:
        'Die Zeilen, die die Tabelle beim Öffnen zeigt; eine Zeile muss alle Bedingungen erfüllen. Der Filter der Tabelle schränkt innerhalb dieses Bereichs weiter ein.',
      addFilter: 'Bedingung hinzufügen',
      noFilters: 'Keine Bedingungen; alle Zeilen werden angezeigt.',
      filterField: 'Feld',
      operator: 'Bedingung',
      value: 'Wert',
      days: 'Anzahl der Tage',
      density: 'Zeilenhöhe',
      densities: {
        compact: 'Kompakt',
        standard: 'Standard',
        comfortable: 'Großzügig',
      },
      pageSize: 'Zeilen pro Seite',
      reset: 'Standard wiederherstellen',
      done: 'Fertig',
      close: 'Schließen',
      cancel: 'Abbrechen',
      setEveryoneDefault: 'Als Standard für alle festlegen',
      publishTitle: 'Diese Einstellungen als Standard für alle festlegen?',
      publishDescription:
        'Wer keine eigenen Einstellungen hat, sieht die Tabelle mit diesen Spalten, dieser Sortierung, diesem Standardfilter und dieser Anzeige. Wer eigene Einstellungen hat, ist nicht betroffen.',
      publishConfirm: 'Als Standard festlegen',
      restoreOwnDefault: 'Tabellenstandard wiederherstellen',
      restoreTitle:
        'Den eigenen Standard der Tabelle für alle wiederherstellen?',
      restoreDescription:
        'Wer keine eigenen Einstellungen hat, sieht die Tabelle wieder so, wie die Anwendung sie festlegt. Wer eigene Einstellungen hat, ist nicht betroffen.',
      restoreConfirm: 'Wiederherstellen',
    },
  },
};

export default deDE;
