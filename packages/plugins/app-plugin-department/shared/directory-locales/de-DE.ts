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
    subjectLeaders: 'Leitung der Hauptabteilung der Bezugsperson',
    subjectSuperiors: 'Vorgesetzte der Bezugsperson',
  },
  choose: 'Abteilungen auswählen',
  noDepartmentOptions: 'Keine Abteilungen gefunden',
  missing: 'Abteilung nicht gefunden ({{id}})',
  loadError: 'Abteilungen konnten nicht geladen werden.',
  below: 'Unterabteilungen einbeziehen',
  level: 'Ebene',
  direct: 'Direkte Vorgesetzte bevorzugen',
};

export default deDE;
