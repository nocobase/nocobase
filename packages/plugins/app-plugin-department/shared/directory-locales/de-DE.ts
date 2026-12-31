import type { DirectoryResource } from './en-US.js';

const deDE: DirectoryResource = {
  Departments: 'Abteilungen',
  Read: 'Anzeigen',
  Manage: 'Verwalten',
  recordAccess: {
    myDepartment: 'Meine Abteilungen',
    myDepartmentHint:
      'Datensätze, die einer Ihrer Abteilungen zugewiesen sind.',
    myDepartmentAndBelow: 'Meine Abteilungen und Unterabteilungen',
    myDepartmentAndBelowHint:
      'Datensätze, die einer Ihrer Abteilungen oder deren Unterabteilungen zugewiesen sind.',
  },
  userScopes: {
    members: 'Abteilungsmitglieder',
    leaders: 'Abteilungsleitungen',
    subjectLeaders: 'Leitung der Hauptabteilung',
    subjectSuperiors: 'Vorgesetzte',
    fixedLeaders: 'Leitungen bestimmter Abteilungen',
    fixedMembers: 'Mitglieder bestimmter Abteilungen',
    edit: {
      department: 'Abteilung von {{subject}}',
      own: 'Eigene Abteilung',
      up: 'Übergeordnete Abteilung, Ebene {{up}}',
      onVacant: 'Wenn niemand sie leitet',
      ascend: 'In der übergeordneten Abteilung suchen',
      stop: 'Als unbesetzt behandeln',
      ledBySubject:
        'Wird diese Abteilung von {{subject}} geleitet, wird die übergeordnete Abteilung verwendet.',
      superior: 'Vorgesetzte von {{subject}}',
      directSuperior: 'Direkte Vorgesetzte',
      superiorLevel: 'Vorgesetzte, Ebene {{level}}',
      otherLevel: 'Andere Ebene…',
      level: 'Ebene',
      levelRange: 'Geben Sie eine ganze Zahl von 1 bis {{max}} ein.',
      levelMinimum: 'Geben Sie eine ganze Zahl ab 1 ein.',
      findBy: 'Vorgesetzte ermitteln nach',
      byDepartment: 'Abteilungsstruktur',
      direct: 'Direkte Vorgesetzte zuerst',
      primaryOnly:
        'Es zählt nur die Hauptabteilung von {{subject}}, auch wenn niemand sie leitet.',
    },
    describe: {
      leadersOwn: 'Leitung der Abteilung von {{subject}}',
      leadersUp:
        'Leitung der übergeordneten Abteilung (Ebene {{up}}) von {{subject}}',
      leadersPrimary: 'Leitung der Hauptabteilung von {{subject}}',
      membersOwn: 'Mitglieder der Abteilung von {{subject}}',
      membersUp:
        'Mitglieder der übergeordneten Abteilung (Ebene {{up}}) von {{subject}}',
      below: '{{people}} (mit Unterabteilungen)',
      stop: '{{people}} (unbesetzt, wenn niemand sie leitet)',
      superior: 'Direkte Vorgesetzte von {{subject}}',
      superiorLevel: 'Vorgesetzte (Ebene {{level}}) von {{subject}}',
      direct: '{{people}} (direkte Vorgesetzte zuerst)',
      fixedLeaders: 'Leitung von {{departments}}',
      fixedMembers: 'Mitglieder von {{departments}}',
      separator: ', ',
    },
  },
  peopleTrace: {
    up: 'Übergeordnete Abteilung, Ebene {{up}}: {{department}}',
    level: 'Vorgesetzte, Ebene {{level}}',
    directSuperior: 'Direkte Vorgesetzte',
    vacant: 'keine Leitung',
    self: 'leitet sie selbst',
    below: 'mit Unterabteilungen',
    noPrimary: 'Keine Hauptabteilung',
    beyondRoot: 'Keine übergeordnete Abteilung auf Ebene {{up}}',
    noSuperior: 'keine',
    byDepartment:
      'keine direkten Vorgesetzten hinterlegt, über die Abteilung ermittelt',
  },
  choose: 'Abteilungen auswählen',
  noDepartmentOptions: 'Keine Abteilungen gefunden',
  missing: 'Abteilung nicht gefunden ({{id}})',
  loadError: 'Abteilungen konnten nicht geladen werden.',
  below: 'Unterabteilungen einbeziehen',
};

export default deDE;
