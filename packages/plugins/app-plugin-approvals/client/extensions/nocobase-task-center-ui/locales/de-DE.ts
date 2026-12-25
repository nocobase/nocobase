import type { TaskCenterUiLocale } from './en-US.js';

const deDE: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Aufgabenquellen',
      search: 'Aufgabentypen suchen',
      noMatches: 'Kein passender Aufgabentyp',
      clearSearch: 'Suche löschen',
      expand: '{{name}} aufklappen',
      collapse: '{{name}} zuklappen',
      subjects: 'Aufgabentypen von {{name}}',
      pending: '{{count}} zu erledigen',
    },
    tabs: {
      pending: 'Zu erledigen',
      closed: 'Erledigt',
      all: 'Alle',
    },
    groups: {
      today: 'Heute',
      yesterday: 'Gestern',
      earlier: 'Früher',
    },
    time: {
      received: 'Eingegangen {{time}}',
      closed: 'Abgeschlossen {{time}}',
    },
    selection: {
      select: '„{{name}}“ auswählen',
      lockedTask:
        '„{{name}}“ ist nicht verfügbar: {{type}} ist ausgewählt, und nur Aufgaben desselben Typs lassen sich gemeinsam auswählen',
      otherType:
        '{{type}} ist ausgewählt; nur Aufgaben desselben Typs lassen sich gemeinsam auswählen',
      unsupportedTask: '„{{name}}“ unterstützt keine Sammelaktionen',
      unsupported: 'Aufgaben dieses Typs werden einzeln bearbeitet',
    },
    bulk: {
      label: 'Sammelaktionen',
      selected: '{{count}} ausgewählt',
      clear: 'Auswahl aufheben',
      cancel: 'Abbrechen',
      skipped:
        'Weitere ausgewählte Aufgaben, die dies nicht unterstützen und unverändert bleiben: {{count}}.',
    },
    empty: {
      pending: {
        title: 'Alles erledigt',
        description: 'Hier wartet nichts auf Sie.',
      },
      closed: {
        title: 'Noch nichts erledigt',
        description:
          'Hier erscheinen Aufgaben, die Sie erledigt haben oder die abgebrochen wurden.',
      },
      all: {
        title: 'Keine Aufgaben',
        description:
          'Aufgaben dieses Typs erscheinen hier, sobald sie bei Ihnen eingehen.',
      },
      showAll: 'Alle anzeigen',
    },
    loading: 'Aufgaben werden geladen',
    pagination: {
      label: 'Seiten',
      summary: 'Seite {{page}} von {{pages}}, {{total}} Aufgaben',
      previous: 'Zurück',
      next: 'Weiter',
    },
  },
};

export default deDE;
