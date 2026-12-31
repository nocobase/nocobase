import type { SchedulerResource } from './en-US.js';

const deDE: SchedulerResource = {
  nav: {
    automation: 'Automatisierung',
  },
  authorization: {
    title: 'Zeitpläne',
    read: 'Lesen',
    manage: 'Verwalten',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Ausführungsverlauf der Zeitpläne bereinigen',
      description:
        'Löscht Ausführungen, die älter als die Aufbewahrungsdauer sind, und hält jeden Zeitplan unter seiner Höchstzahl; fehlgeschlagene Ausführungen bleiben für die gesamte Aufbewahrungsdauer erhalten.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Zeitplan aktivieren',
      disableSchedule: 'Zeitplan deaktivieren',
      runSchedule: 'Zeitplan jetzt ausführen',
      retryOccurrence: 'Ausführung erneut versuchen',
      updateConfig: 'Scheduler-Einstellungen ändern',
    },
  },
};

export default deDE;
