import type { DirectoryResource } from './en-US.js';

const frFR: DirectoryResource = {
  Departments: 'Services',
  Read: 'Consulter',
  Manage: 'Gérer',
  recordAccess: {
    myDepartment: 'Mes services',
    myDepartmentHint: 'Enregistrements affectés à l’un de vos services.',
    myDepartmentAndBelow: 'Mes services et leurs sous-services',
    myDepartmentAndBelowHint:
      'Enregistrements affectés à l’un de vos services ou à ses sous-services.',
  },
  userScopes: {
    members: 'Membres des services',
    leaders: 'Responsables des services',
    subjectLeaders:
      'Responsables du service principal de la personne de référence',
    subjectSuperiors: 'Supérieurs de la personne de référence',
  },
  choose: 'Choisir des services',
  noDepartmentOptions: 'Aucun service trouvé',
  missing: 'Service introuvable ({{id}})',
  loadError: 'Impossible de charger les services.',
  below: 'Inclure les sous-services',
  level: 'Niveau',
  direct: 'Privilégier les supérieurs directs',
};

export default frFR;
