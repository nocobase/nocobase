import type { DirectoryResource } from './en-US.js';

const frFR: DirectoryResource = {
  Departments: 'Départements',
  Read: 'Consulter',
  Manage: 'Gérer',
  recordAccess: {
    myDepartment: 'Mes départements',
    myDepartmentHint: 'Enregistrements affectés à l’un de vos départements.',
    myDepartmentAndBelow: 'Mes départements et leurs sous-départements',
    myDepartmentAndBelowHint:
      'Enregistrements affectés à l’un de vos départements ou à ses sous-départements.',
  },
  userScopes: {
    members: 'Membres des départements',
    leaders: 'Responsables des départements',
    subjectLeaders:
      'Responsables du département principal de la personne de référence',
    subjectSuperiors: 'Supérieurs de la personne de référence',
  },
  choose: 'Choisir des départements',
  noDepartmentOptions: 'Aucun département trouvé',
  missing: 'Département introuvable ({{id}})',
  loadError: 'Impossible de charger les départements.',
  below: 'Inclure les sous-départements',
  level: 'Niveau',
  direct: 'Privilégier les supérieurs directs',
};

export default frFR;
