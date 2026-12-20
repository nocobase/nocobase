import type notificationsEnUS from './notifications.en-US.js';

const notificationsDeDE: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: 'Genehmigungen',
    category: 'Genehmigungen',
    todo: {
      name: 'Genehmigungsaufgaben',
      trigger:
        'Ein Antrag wartet auf Sie, jemand erinnert Sie oder eine Aufgabe braucht eine bearbeitende Person.',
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
      'Die Bearbeitenden, die Personen in Kopie oder die antragstellende Person; Administratoren für eine Aufgabe ohne Bearbeitende.',
    businessRule:
      'Jede Aufgabe und jedes Ergebnis wird einmal über die in der Genehmigung festgelegten Kanäle gemeldet.',
    languagePolicy: 'In der bevorzugten Sprache der jeweiligen Person.',
    variables: {
      title: 'Was passiert ist',
      body: 'Nachrichtentext',
    },
  },
  audit: {
    operations: {
      retryExternalSync:
        'Eine externe Genehmigungssynchronisierung erneut versuchen',
      executeAction: 'Eigene Genehmigungsaktion ausführen',
      terminate: 'Genehmigungsantrag beenden',
      handover: 'Genehmigungsaufgaben übergeben',
      publish: 'Genehmigungsablauf veröffentlichen',
      createVersion: 'Genehmigungsversion erstellen',
      editVersion: 'Genehmigungsversion bearbeiten',
      deleteVersion: 'Genehmigungsversion löschen',
      activate: 'Genehmigungsversion aktivieren',
      rollback: 'Genehmigungsablauf zurücksetzen',
      deleteFlow: 'Genehmigungsablauf löschen',
      settings: 'Einstellungen eines Genehmigungsablaufs ändern',
      versionEnv: 'Personen einer Genehmigungsversion festlegen',
      importPackages: 'Genehmigungspakete importieren',
    },
  },
};

export default notificationsDeDE;
