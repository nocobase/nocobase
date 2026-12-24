import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Schließen',
    done: 'Fertig',
  },
  dataTable: {
    noResults: 'Keine Ergebnisse',
    sortAscending: 'Aufsteigend',
    sortDescending: 'Absteigend',
    sort: 'Sortieren',
    sortBy: 'Sortieren nach',
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}})',
    selectPage: 'Alle auf dieser Seite auswählen',
    hideColumn: 'Ausblenden',
    view: 'Ansicht',
    toggleColumns: 'Spalten ein- oder ausblenden',
    selectedCount: '{{selected}} von {{total}} Zeilen ausgewählt',
    rowsPerPage: 'Zeilen pro Seite',
    pageOf: 'Seite {{page}} von {{pageCount}}',
    firstPage: 'Zur ersten Seite',
    previousPage: 'Zur vorherigen Seite',
    nextPage: 'Zur nächsten Seite',
    lastPage: 'Zur letzten Seite',
  },
  formFeedback: {
    required: 'Füllen Sie dieses Feld aus.',
    invalidValue: 'Prüfen Sie diesen Wert.',
    field:
      'Dieser Wert wurde abgelehnt. Prüfen Sie ihn und versuchen Sie es erneut.',
    invalid: 'Prüfen Sie die markierten Felder und versuchen Sie es erneut.',
    failed:
      'Speichern fehlgeschlagen. Ihre Eingaben sind noch da. Versuchen Sie es erneut.',
    network:
      'Keine Verbindung. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut. Ihre Eingaben sind noch da.',
    denied:
      'Mit Ihren aktuellen Berechtigungen können Sie dieses Formular nicht absenden. Ihre Eingaben sind noch da.',
  },
  listFeedback: {
    loading: 'Wird geladen',
    empty: 'Noch keine Daten',
    noResults: 'Keine Ergebnisse',
    forbidden: 'Zugriff verweigert',
    unauthenticated: 'Sitzung abgelaufen',
    failed: 'Liste konnte nicht geladen werden',
    refreshFailed:
      'Aktualisierung fehlgeschlagen; es werden die vorherigen Daten angezeigt',
    retry: 'Erneut versuchen',
    retrying: 'Neuer Versuch…',
    clear: 'Filter zurücksetzen',
    signIn: 'Anmelden',
  },
  status: {
    loading: 'Wird geladen',
    refreshing: 'Wird aktualisiert',
  },
  pendingFeedback: {
    working: 'Wird bearbeitet…',
    longWait: 'Das dauert länger als üblich. Sie können weiter warten.',
  },
};

export default components;
