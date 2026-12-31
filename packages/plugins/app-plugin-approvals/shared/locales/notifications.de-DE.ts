import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsDeDE: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: 'Genehmigungen',
    category: 'Genehmigungen',
    todo: {
      name: 'Genehmigungsaufgaben',
      trigger:
        'Ein Antrag wartet auf Sie oder eine Aufgabe braucht einen Bearbeiter.',
    },
    cc: {
      name: 'Genehmigungskopien',
      trigger: 'Ihnen wird ein Antrag in Kopie gesendet.',
    },
    result: {
      name: 'Genehmigungsergebnisse',
      trigger:
        'Ihr Antrag wird genehmigt, abgelehnt, zurückgegeben oder beendet.',
    },
    recipients:
      'Die Bearbeiter, die Personen in Kopie oder der Antragsteller; Administratoren, wenn für eine Aufgabe niemand gefunden wurde.',
    businessRule:
      'Wird je Aufgabe oder Ergebnis einmal über die Kanäle gesendet, die der Genehmigungsadministrator ausgewählt hat.',
    languagePolicy: 'In der bevorzugten Sprache der jeweiligen Person.',
    variables: {
      title: 'Was passiert ist',
      body: 'Nachrichtentext',
    },
  },
  audit: {
    operations: {
      executeAction: 'Eigene Genehmigungsaktion ausführen',
      terminate: 'Genehmigungsantrag beenden',
      handover: 'Genehmigungsaufgaben übergeben',
      publish: 'Genehmigungsablauf veröffentlichen',
      createVersion: 'Genehmigungsversion erstellen',
      editVersion: 'Genehmigungsversion bearbeiten',
      deleteVersion: 'Genehmigungsversion löschen',
      activate: 'Genehmigungsversion verwenden',
      rollback: 'Genehmigungsablauf zurücksetzen',
      deleteFlow: 'Genehmigungsablauf löschen',
      settings: 'Einstellungen eines Genehmigungsablaufs ändern',
      copyVersion: 'Genehmigungsversion kopieren',
      versionEnv: 'Personen einer Genehmigungsversion festlegen',
      importPackages: 'Genehmigungspakete importieren',
      retryExternalSync:
        'Eine externe Genehmigungssynchronisierung erneut versuchen',
    },
  },
};

export default notificationsDeDE;
